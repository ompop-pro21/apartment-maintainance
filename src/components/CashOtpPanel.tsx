'use client';

import { useState, useTransition } from 'react';
import { generateCashOtp, verifyCashOtp } from '@/actions';
import type { Invoice, Flat } from '@/types';
import { KeyRound, ArrowRight, CheckCircle, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { NeoCard, NeoButton, NeoInput, NeoSelect } from './NeoComponents';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function CashOtpPanel({ invoices }: { invoices: (Invoice & { flats: Flat })[] }) {
  const router = useRouter();
  const [step, setStep] = useState<'idle' | 'otp-sent' | 'done'>('idle');
  const [selectedInvoice, setSelectedInvoice] = useState<string>('');
  const [otp, setOtp] = useState('');
  const [isPending, startTransition] = useTransition();

  const pendingInvoices = invoices.filter(i => i.status === 'Pending' || i.status === 'Overdue' || i.status === 'Pending_Cash_Approval');

  function handleGenerate() {
    if (!selectedInvoice) return alert('Select an invoice to target.');
    const invoice = invoices.find(i => i.id === selectedInvoice);
    if (!invoice) return;
    startTransition(async () => {
      const result = await generateCashOtp(selectedInvoice, invoice.flats?.phone ?? '');
      if (result?.error) return alert(result.error);
      setStep('otp-sent');
    });
  }

  function handleVerify() {
    if (!otp || otp.length !== 6) return alert('Enter the 6-digit handshake pin.');
    startTransition(async () => {
      const result = await verifyCashOtp(selectedInvoice, otp);
      if (result?.error) return alert(result.error);
      setStep('done');
      setTimeout(() => { router.refresh(); setStep('idle'); setOtp(''); setSelectedInvoice(''); }, 3000);
    });
  }

  if (pendingInvoices.length === 0) {
    return (
      <NeoCard className="lg:col-span-1 md:col-span-2 flex items-center justify-center pt-8 text-center" bgColor="bg-[#a3e635]">
        <CheckCircle size={32} className="mx-auto mb-2 text-black" />
        <h2 className="font-black text-xl uppercase tracking-tight">No Pending Cash</h2>
      </NeoCard>
    );
  }

  return (
    <NeoCard className="lg:col-span-1 md:col-span-2">
      <div className="flex items-center gap-3 mb-6 border-b-4 border-black pb-4 -mx-6 px-6">
        <div className="bg-[#ff99cc] p-2 rounded-lg border-2 border-black"><KeyRound size={24} /></div>
        <h2 className="font-black text-xl uppercase tracking-tight">Handshake</h2>
        <span className="ml-auto bg-black text-white text-xs font-mono px-2 py-1 rounded font-bold">OFFLINE</span>
      </div>
      
      <div className="space-y-4 flex flex-col h-full justify-between pop-in">
        
        {step === 'idle' && (
          <>
            <div>
              <label className="block font-bold text-sm uppercase mb-2">Select Invoice / Flat</label>
              <div className="relative">
                <NeoSelect value={selectedInvoice} onChange={(e: any) => setSelectedInvoice(e.target.value)}>
                  <option value="">— Choose… —</option>
                  {pendingInvoices.map(inv => (
                    <option key={inv.id} value={inv.id}>
                      Flat {inv.flats?.flat_number} - {MONTHS[inv.month - 1]} {inv.year} (₹{(inv.base_amount + inv.penalty_amount)})
                    </option>
                  ))}
                </NeoSelect>
                <div className="absolute right-4 top-4 pointer-events-none">
                    <ArrowRight size={20} className="rotate-90" />
                </div>
              </div>
            </div>
            <NeoButton bgColor="bg-[#ff99cc]" className="w-full mt-6 py-4 text-sm" onClick={handleGenerate} disabled={isPending}>
              {isPending ? <Loader2 size={20} className="animate-spin" /> : 'Trigger OTP Handshake'}
            </NeoButton>
          </>
        )}

        {step === 'otp-sent' && (
          <>
            <div>
              <label className="block font-bold text-sm uppercase mb-2 text-green-600">OTP Sent. Enter PIN:</label>
              <NeoInput
                type="text"
                maxLength={6}
                value={otp}
                onChange={(e: any) => setOtp(e.target.value.replace(/\D/, ''))}
                placeholder="000000"
                className="text-center text-3xl tracking-widest bg-yellow-50"
              />
            </div>
            <div className="grid grid-cols-2 gap-4 mt-6 text-sm">
              <NeoButton bgColor="bg-white" className="py-4" onClick={() => { setStep('idle'); setOtp(''); }}>
                Abort
              </NeoButton>
              <NeoButton bgColor="bg-[#a3e635]" className="py-4" onClick={handleVerify} disabled={isPending || otp.length !== 6}>
                {isPending ? <Loader2 size={16} className="animate-spin" /> : 'Confirm'}
              </NeoButton>
            </div>
          </>
        )}

        {step === 'done' && (
          <div className="text-center py-6">
            <CheckCircle size={48} className="mx-auto text-green-600 mb-2" />
            <p className="font-black text-xl uppercase">Verified!</p>
          </div>
        )}

      </div>
    </NeoCard>
  );
}
