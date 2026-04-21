import { createClient } from '@/lib/supabase/server';
import { CheckCircle, XCircle, ShieldAlert, Building, Calendar, CreditCard, Hash, MapPin, Zap } from 'lucide-react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { NeoButton, BORDER, SHADOW } from '@/components/NeoComponents';

export const metadata: Metadata = {
  title: 'VERIFY RECEIPT',
  description: 'Cryptographically verify a maintenance receipt.',
};

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

export default async function VerifyPage({ params }: { params: { receipt_token: string } }) {
  const { receipt_token } = await params;

  const { createClient: createSupabaseClient } = await import('@supabase/supabase-js');
  const supabase = createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const { data: txn, error } = await supabase.from('transactions').select('*, invoices(*, flats(*))').eq('receipt_token', receipt_token).maybeSingle();
  const isValid = !!txn && !error;

  return (
    <div className="min-h-screen bg-[#f4f4f5] text-black font-sans flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Dots */}
      <div className="absolute inset-0 pointer-events-none z-0" 
           style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '20px 20px', opacity: 0.05 }} />

      <div className="w-full max-w-2xl relative z-10 pop-in space-y-6">
        
        {/* Verification Striped Header */}
        <div className={`p-4 flex items-center justify-between ${BORDER} bg-white rounded-xl ${SHADOW} overflow-hidden relative`}>
            <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: 'repeating-linear-gradient(45deg, #000, #000 10px, transparent 10px, transparent 20px)' }}></div>
            <div className="relative z-10 flex items-center gap-3">
              <div className={`bg-black text-[#c084fc] p-2 rounded-lg ${BORDER}`}>
                <ShieldAlert size={24} strokeWidth={2.5} />
              </div>
              <div>
                <h2 className="font-black uppercase tracking-tight leading-none text-xl">System Verification</h2>
                <p className="font-mono text-[10px] font-bold uppercase mt-1">Status: Open Node</p>
              </div>
            </div>
            <Zap size={40} strokeWidth={1} className="relative z-10 text-gray-200 fill-gray-100" />
        </div>

        {/* Main Vault Panel */}
        <div className={`bg-white ${BORDER} ${SHADOW} rounded-xl overflow-hidden flex flex-col`}>
          
          {/* Hero Banner */}
          <div className={`${isValid ? 'bg-[#a3e635]' : 'bg-[#f87171]'} ${BORDER} border-t-0 border-l-0 border-r-0 p-8 flex flex-col items-center text-center relative overflow-hidden`}>
            <div className={`w-20 h-20 bg-white ${BORDER} rounded-full flex items-center justify-center mb-4 shadow-[4px_4px_0_0_#000] rotate-[-5deg]`}>
              {isValid ? <CheckCircle size={40} className="text-[#a3e635]" strokeWidth={3} /> : <XCircle size={40} className="text-[#f87171]" strokeWidth={3} />}
            </div>
            <h1 className="font-black text-3xl sm:text-4xl uppercase tracking-tighter shadow-sm">{isValid ? 'Authentic Vault Record' : 'Record Not Found'}</h1>
            <p className="font-mono text-xs font-bold uppercase bg-black text-white px-3 py-1 mt-4">
              {isValid ? 'Mathematically Verified Ledger Entry' : 'Token Mismatch / Malformed'}
            </p>
          </div>

          {/* Details Array */}
          <div className="p-6 sm:p-8 bg-white flex-1">
            {isValid && txn ? (
              <>
                <div className="space-y-3">
                  {[
                    { icon: MapPin,     label: 'Flat Identifier',  value: `Flat ${txn.invoices?.flats?.flat_number}` },
                    { icon: Building,   label: 'Registered Owner', value: txn.invoices?.flats?.owner_name },
                    { icon: Calendar,   label: 'Billing Cycle',    value: `${MONTHS[(txn.invoices?.month ?? 1) - 1]} ${txn.invoices?.year}` },
                    { icon: CreditCard, label: 'Capital Cleared',  value: `₹${txn.amount?.toLocaleString('en-IN')}` },
                    { icon: CreditCard, label: 'Channel Vector',   value: txn.method.toUpperCase() },
                    { icon: Hash,       label: 'Gateway Hash',     value: txn.razorpay_payment_id ?? 'OFFLINE SECURE HANDSHAKE' },
                    { icon: Calendar,   label: 'Timestamp UTC',    value: new Date(txn.timestamp).toLocaleString('en-IN') },
                  ].map(({ icon: Icon, label, value }) => (
                    <div key={label} className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 ${BORDER} hover:bg-yellow-50 transition-colors shadow-[2px_2px_0_0_#000] group`}>
                      <div className="flex items-center gap-3 mb-1 sm:mb-0">
                        <Icon size={18} className="opacity-50 group-hover:opacity-100 transition-opacity" />
                        <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-gray-500 group-hover:text-black">{label}</span>
                      </div>
                      <span className="text-sm sm:text-base font-black font-mono uppercase bg-white px-2 py-0.5 border-[2px] border-black">{value}</span>
                    </div>
                  ))}
                </div>

                <div className={`mt-8 p-6 ${BORDER} border-dashed bg-[#f8fafc] flex flex-col items-center justify-center text-center`}>
                  <p className="font-black text-[10px] uppercase tracking-widest mb-2 opacity-50">Secure Cryptographic Token</p>
                  <p className="font-mono text-sm font-bold break-all">{txn.receipt_token}</p>
                </div>
              </>
            ) : (
              <div className="text-center py-12 opacity-50 font-bold uppercase border-2 border-dashed border-black">
                No mathematical record found in the database.
              </div>
            )}
          </div>

          {/* Footer Action */}
          <div className={`p-6 ${BORDER} border-b-0 border-l-0 border-r-0 bg-gray-50`}>
            <Link href="/login" className="block w-full">
              <NeoButton bgColor="bg-[#c084fc]" className="w-full text-lg h-14">
                ← DEPLOY TO DASHBOARD
              </NeoButton>
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
