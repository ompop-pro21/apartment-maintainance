'use client';

import { useState, useTransition } from 'react';
import { createRazorpayOrder } from '@/actions';
import type { Invoice, Flat } from '@/types';
import { CreditCard, AlertTriangle, CheckCircle, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { NeoCard, NeoButton, BORDER, SHADOW } from './NeoComponents';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

declare global {
  interface Window {
    Razorpay: new (opts: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window.Razorpay !== 'undefined') return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export default function PaymentCard({ invoices }: { invoices: (Invoice & { flats: Flat })[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const pendingInvoices = invoices.filter((i) => i.status === 'Pending' || i.status === 'Overdue').sort((a, b) => a.year !== b.year ? a.year - b.year : a.month - b.month);
  const oldestDue = pendingInvoices[0];

  async function handlePay() {
    if (!oldestDue) return;
    startTransition(async () => {
      const result = await createRazorpayOrder(oldestDue.id);
      if ('error' in result) return alert(result.error);

      const loaded = await loadRazorpayScript();
      if (!loaded) return alert('Failed to load checkout script.');

      const rzp = new window.Razorpay({
        key: result.keyId,
        amount: result.amount,
        currency: result.currency,
        order_id: result.orderId,
        name: 'Society Portal',
        description: `Maintenance - ${MONTHS[(oldestDue.month) - 1]} ${oldestDue.year}`,
        theme: { color: '#4ade80' }, 
        handler: () => {
          alert('Payment captured securely!');
          setTimeout(() => { router.refresh(); }, 1500);
        },
      });
      rzp.open();
    });
  }

  if (!oldestDue) {
    return (
      <NeoCard className="flex items-center justify-center text-center gap-4 h-full min-h-[300px]" bgColor="bg-[#a3e635]">
        <CheckCircle size={48} className="text-black mb-2" strokeWidth={2.5} />
        <h2 className="text-xl font-black uppercase tracking-tight">All Dues Cleared</h2>
      </NeoCard>
    );
  }

  const totalDue = pendingInvoices.reduce((s, i) => s + i.base_amount + i.penalty_amount, 0);

  return (
    <NeoCard 
      bgColor="bg-[#e0e7ff]"
      headerTitle="Payment Node" 
      headerIcon={CreditCard}
      headerAction={<span className="bg-[#f87171] text-black text-[10px] px-2 py-0.5 font-mono font-bold rounded uppercase border-[2px] border-black">Arrears</span>}
      className="h-full justify-between"
    >
      <div className="flex flex-col flex-1">
        <div className={`mb-6 bg-white ${BORDER} p-6 ${SHADOW} flex flex-col justify-center items-center text-center`}>
          <p className="font-black text-xs uppercase tracking-wider mb-3">Next Bill to Pay</p>
          <span className={`text-xl font-black font-mono bg-[#c084fc] px-4 py-1.5 ${BORDER} mb-4 inline-block`}>
            {MONTHS[oldestDue.month - 1]} {oldestDue.year}
          </span>
          <span className="text-4xl lg:text-5xl font-black font-mono tracking-tighter">
            ₹{(oldestDue.base_amount + oldestDue.penalty_amount).toLocaleString('en-IN')}
          </span>
          {oldestDue.penalty_amount > 0 && (
            <div className={`mt-4 bg-[#f87171] text-black font-black text-[10px] uppercase px-3 py-1.5 ${BORDER} inline-flex items-center gap-1.5`}>
              <AlertTriangle size={14} /> Late fee included: ₹{oldestDue.penalty_amount}
            </div>
          )}
        </div>
        
        {pendingInvoices.length > 1 && (
          <div className={`mb-4 bg-black text-white font-mono p-3 flex justify-between ${BORDER} text-xs font-bold`}>
            <span>Arrears ({pendingInvoices.length} mos)</span>
            <span>Total: ₹{totalDue.toLocaleString('en-IN')}</span>
          </div>
        )}
      </div>

      <NeoButton onClick={handlePay} disabled={isPending} bgColor="bg-[#60a5fa]" className="w-full mt-auto py-3">
        {isPending ? <Loader2 size={18} className="animate-spin" /> : <><CreditCard size={18} /> PAY BALANCE</>}
      </NeoButton>
    </NeoCard>
  );
}
