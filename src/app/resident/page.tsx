import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import ResidentSidebar from '@/components/ResidentSidebar';
import PaymentCard from '@/components/PaymentCard';
import ReceiptGenerator from '@/components/ReceiptGenerator';
import { 
  Building, 
  Receipt, 
  Wallet, 
  AlertTriangle, 
  Zap, 
  FileDigit,
  ShieldAlert,
  User,
  MoreHorizontal
} from 'lucide-react';
import { NeoCard, BORDER, SHADOW } from '@/components/NeoComponents';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default async function ResidentDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: flat } = await supabase.from('flats').select('*').eq('owner_id', user.id).single();

  const { data: invoices } = await supabase
    .from('invoices').select('*, flats(*)').eq('flat_id', flat?.id).order('year', { ascending: true }).order('month', { ascending: true });

  const { data: transactions } = await supabase
    .from('transactions').select('*, invoices(*, flats(*))').eq('flat_id', flat?.id).order('timestamp', { ascending: false });

  const pending  = invoices?.filter(i => i.status === 'Pending').length ?? 0;
  const overdue  = invoices?.filter(i => i.status === 'Overdue').length ?? 0;
  const paid     = invoices?.filter(i => i.status === 'Paid').length ?? 0;
  const totalDue = invoices?.filter(i => i.status !== 'Paid').reduce((s, i) => s + i.base_amount + i.penalty_amount, 0) ?? 0;

  return (
    <div className="min-h-screen bg-[#f4f4f5] text-black font-sans flex overflow-hidden">
      <ResidentSidebar active="Dashboard" />

      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        
        {/* Top Header Row */}
        <header className="px-4 pt-4 pb-2 flex flex-col sm:flex-row items-stretch gap-4 shrink-0 z-10">
          {/* Main User Banner */}
          <div className={`flex-1 bg-[#4ade80] ${BORDER} rounded-xl p-3 flex items-center gap-3 overflow-hidden relative ${SHADOW}`}>
             {/* Striped Background */}
            <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'repeating-linear-gradient(-45deg, #000, #000 10px, transparent 10px, transparent 20px)' }}></div>
            <div className="bg-black text-[#4ade80] p-2 rounded-lg relative z-10">
              <User size={24} strokeWidth={2.5} />
            </div>
            <div className="relative z-10 flex flex-col justify-center">
              <h2 className="font-black uppercase text-lg tracking-tight leading-none">{flat?.owner_name}</h2>
              <p className="font-mono text-xs font-bold mt-1 uppercase">Node: Flat-{flat?.flat_number}</p>
            </div>
          </div>
          
          <div className={`w-32 bg-white ${BORDER} rounded-xl p-3 flex flex-col items-center justify-center relative ${SHADOW}`}>
            <p className="font-black uppercase text-[10px] tracking-widest text-gray-400">Date Block</p>
            <p className="font-black font-mono text-sm uppercase mt-0.5">{new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</p>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 pt-2" id="dashboard">
          <div className="max-w-[1400px] mx-auto space-y-4">
            
            {/* ROW 1: KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { title: 'Total Outstanding', value: `₹${totalDue.toLocaleString('en-IN')}`, color: 'bg-[#f87171]', icon: Wallet },
                { title: 'Pending Bills', value: pending.toString(), color: 'bg-[#facc15]', icon: FileDigit },
                { title: 'Overdue Arrears', value: overdue.toString(), color: 'bg-[#fb923c]', icon: ShieldAlert },
                { title: 'Cleared Bills', value: paid.toString(), color: 'bg-[#a3e635]', icon: Receipt }
              ].map((kpi, idx) => (
                <div key={idx} className={`${kpi.color} ${BORDER} ${SHADOW} rounded-xl p-5 flex flex-col h-[120px] justify-between relative overflow-hidden group`}>
                  <div className="flex justify-between items-start">
                    <h3 className="font-black uppercase text-sm tracking-tight w-2/3 leading-tight">{kpi.title}</h3>
                    <kpi.icon size={18} className="opacity-70 group-hover:scale-110 transition-transform" />
                  </div>
                  <p className="text-4xl font-black font-mono tracking-tighter">{kpi.value.length > 5 ? kpi.value.slice(0,6)+'..' : kpi.value}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
               {/* ROW 2: Payment Card */}
              <div className="lg:col-span-1">
                <PaymentCard invoices={(invoices ?? []) as any} />
              </div>

               {/* ROW 2: Ledger Data */}
              <NeoCard 
                className="lg:col-span-2" 
                headerTitle="Invoice Ledger" 
                noPadding
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-gray-50 border-b-[3px] border-black">
                      <tr>
                        <th className="py-3 px-5 font-black uppercase text-xs tracking-wider">Cycle</th>
                        <th className="py-3 px-5 font-black uppercase text-xs tracking-wider">Base</th>
                        <th className="py-3 px-5 font-black uppercase text-xs tracking-wider">Penalty</th>
                        <th className="py-3 px-5 font-black uppercase text-xs tracking-wider">Total</th>
                        <th className="py-3 px-5 font-black uppercase text-xs tracking-wider">State</th>
                      </tr>
                    </thead>
                    <tbody className="font-mono text-sm font-bold">
                      {(!invoices || invoices.length === 0) ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-gray-500 bg-gray-50 border-[2px] border-dashed border-gray-400 m-4 block w-11/12 mx-auto uppercase">NO INVOICES</td>
                        </tr>
                      ) : (
                        invoices.map((inv) => (
                          <tr key={inv.id} className="hover:bg-gray-100 transition-colors">
                            <td className="border-b-2 border-dashed border-gray-200 py-3 px-5">{MONTHS[inv.month - 1]} {inv.year}</td>
                            <td className="border-b-2 border-dashed border-gray-200 py-3 px-5">₹{inv.base_amount}</td>
                            <td className={`border-b-2 border-dashed border-gray-200 py-3 px-5 ${inv.penalty_amount > 0 ? "text-red-500" : ""}`}>
                              {inv.penalty_amount > 0 ? `+₹${inv.penalty_amount}` : '—'}
                            </td>
                            <td className="border-b-2 border-dashed border-gray-200 py-3 px-5 font-black text-lg">
                              ₹{(inv.base_amount + inv.penalty_amount).toLocaleString('en-IN')}
                            </td>
                            <td className="border-b-2 border-dashed border-gray-200 py-3 px-5">
                              <span className={`inline-flex items-center justify-center text-black px-3 py-1 border-[2px] border-black rounded shadow-[2px_2px_0px_0px_#000] font-sans font-black text-[10px] uppercase tracking-wider ${
                                inv.status === 'Paid' ? 'bg-[#4ade80]' :
                                inv.status === 'Overdue' ? 'bg-[#f87171]' : 'bg-[#facc15]'
                              }`}>
                                {inv.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </NeoCard>
            </div>
            
            <div className="grid grid-cols-1 pb-8" id="history">
              <ReceiptGenerator transactions={(transactions ?? []) as any} flatNumber={flat?.flat_number ?? '—'} />
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}
