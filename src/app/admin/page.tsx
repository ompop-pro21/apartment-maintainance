import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { logoutAction, addExpense } from '@/actions';
import AdminExportButton from '@/components/AdminExportButton';
import CashOtpPanel from '@/components/CashOtpPanel';
import { NeoCard, NeoButton, NeoInput, NeoSelect } from '@/components/NeoComponents';
import { 
  Building, 
  Receipt, 
  Wallet, 
  LogOut, 
  AlertTriangle, 
  Upload, 
  Plus, 
  Zap, 
  FileDigit,
  ShieldAlert,
  LayoutDashboard,
  KeyRound
} from 'lucide-react';
import Link from 'next/link';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default async function AdminDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.user_metadata?.role !== 'admin') redirect('/login');

  const { data: flats } = await supabase.from('flats').select('*, invoices(*)').order('flat_number');
  const { data: transactions } = await supabase.from('transactions').select('*, invoices(*, flats(*))').order('timestamp', { ascending: false }).limit(50);
  const { data: expenses } = await supabase.from('expenses').select('*').order('timestamp', { ascending: false });

  const allInvoices = (flats ?? []).flatMap((f: any) => f.invoices ?? []);
  const totalCollected = (transactions ?? []).reduce((s: number, t: any) => s + t.amount, 0);
  const totalPending   = allInvoices.filter((i: any) => i.status !== 'Paid').length;
  const totalOverdue   = allInvoices.filter((i: any) => i.status === 'Overdue').length;
  const totalExpenses  = (expenses ?? []).reduce((s: number, e: any) => s + e.amount, 0);

  const allPendingInvoices = (flats ?? []).flatMap((f: any) =>
    (f.invoices ?? [])
      .filter((i: any) => i.status !== 'Paid')
      .map((i: any) => ({ ...i, flats: f }))
  );

  const expenseCategories = ["Electricity", "Plumbing", "Security", "Housekeeping", "Lift Maintenance", "Garden", "Miscellaneous"];

  return (
    <div className="min-h-screen bg-[#f4f0ec] text-black font-sans flex relative z-10 selection:bg-pink-300">
      {/* --- Sidebar --- */}
      <aside className="w-72 hidden md:flex flex-col border-r-4 border-black bg-white z-20 sticky top-0 h-screen">
        <div className="p-8 border-b-4 border-black bg-[#ffcc00]">
          <h1 className="font-black text-3xl uppercase tracking-tighter leading-none flex items-center gap-3">
            <Zap size={36} className="fill-black" />
            Society<br/>Portal
          </h1>
          <div className="mt-4 inline-block bg-black text-white font-mono text-xs px-2 py-1 font-bold rounded">
            ADMIN // v2.0
          </div>
        </div>

        <nav className="flex-1 p-6 space-y-4 overflow-y-auto">
          {[
            { name: 'Overview',     icon: LayoutDashboard, href: '#overview' },
            { name: 'All Flats',    icon: Building,        href: '#flats' },
            { name: 'Transactions', icon: Receipt,         href: '#transactions' },
            { name: 'Cash OTP',     icon: KeyRound,        href: '#cash' },
            { name: 'Expenses',     icon: Wallet,          href: '#expenses' },
          ].map((item) => (
            <a
              key={item.name}
              href={item.href}
              className="w-full flex items-center gap-4 px-4 py-3 font-bold text-lg border-4 border-black rounded-xl transition-all bg-white hover:bg-gray-100 hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] text-black decoration-transparent"
            >
              <item.icon size={24} strokeWidth={2.5} />
              {item.name}
            </a>
          ))}
        </nav>

        <div className="p-6 border-t-4 border-black bg-gray-50">
          <form action={logoutAction}>
            <button type="submit" className="w-full flex items-center justify-center gap-3 px-4 py-3 font-black text-red-600 border-4 border-black bg-white rounded-xl hover:bg-red-50 hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all">
              <LogOut size={20} strokeWidth={3} />
              SIGN OUT
            </button>
          </form>
        </div>
      </aside>

      {/* --- Main Content --- */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden z-20">
        
        {/* Top Header */}
        <header className="border-b-4 border-black bg-white flex flex-col sm:flex-row items-stretch shrink-0">
          {/* Warning Banner */}
          <div className="flex-1 bg-yellow-300 p-4 flex items-center gap-3 border-b-4 sm:border-b-0 sm:border-r-4 border-black overflow-hidden relative group cursor-not-allowed">
             {/* Striped Background effect */}
            <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 10px, #000 10px, #000 20px)' }}></div>
            <ShieldAlert size={28} className="fill-black text-yellow-300 relative z-10 animate-pulse" />
            <div className="relative z-10">
              <h2 className="font-black uppercase text-xl tracking-tight leading-none">Observer Mode</h2>
              <p className="font-mono text-sm font-bold mt-1">STATE_MUTATIONS = READ_ONLY</p>
            </div>
          </div>
          
          {/* Actions */}
          <div className="p-4 flex items-center justify-between sm:justify-end gap-4 bg-white">
            <div className="md:hidden font-black text-xl flex items-center gap-2">
              <Zap className="fill-[#ffcc00]" /> SP
            </div>
            <AdminExportButton transactions={transactions ?? []} />
          </div>
        </header>

        {/* Bento Grid Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8 pb-12 pop-in">
            
            {/* KPI Cards (Top Row) */}
            <NeoCard bgColor="bg-[#a3e635]">
              <h3 className="font-bold uppercase text-sm mb-2 opacity-80 flex items-center justify-between">
                Total Collected <Wallet size={16}/>
              </h3>
              <p className="text-4xl lg:text-5xl font-black font-mono mt-auto">₹{totalCollected.toLocaleString('en-IN')}</p>
            </NeoCard>

            <NeoCard bgColor="bg-[#facc15]">
              <h3 className="font-bold uppercase text-sm mb-2 opacity-80 flex items-center justify-between">
                Pending Invoices <FileDigit size={16}/>
              </h3>
              <p className="text-4xl lg:text-5xl font-black font-mono mt-auto">{totalPending}</p>
            </NeoCard>

            <NeoCard bgColor="bg-[#f87171]">
              <h3 className="font-bold uppercase text-sm mb-2 opacity-80 flex items-center justify-between">
                Overdue Invoices <AlertTriangle size={16}/>
              </h3>
              <p className="text-4xl lg:text-5xl font-black font-mono mt-auto">{totalOverdue}</p>
            </NeoCard>

            <NeoCard bgColor="bg-[#60a5fa]">
              <h3 className="font-bold uppercase text-sm mb-2 opacity-80 flex items-center justify-between">
                Total Expenses <Receipt size={16}/>
              </h3>
              <p className="text-4xl lg:text-5xl font-black font-mono mt-auto">₹{totalExpenses.toLocaleString('en-IN')}</p>
            </NeoCard>

            {/* Handshake Box (Mid Row Left) */}
            <div id="cash" className="lg:col-span-1 md:col-span-2 h-full">
              <CashOtpPanel invoices={allPendingInvoices as any} />
            </div>

            {/* Live Flat Status (Mid Row Right) */}
            <NeoCard className="lg:col-span-3 md:col-span-2" noPadding id="flats">
              <div className="p-6 border-b-4 border-black bg-[#f0f0f0] flex justify-between items-center">
                <h2 className="font-black text-xl uppercase tracking-tight flex items-center gap-3">
                  <div className="w-3 h-3 bg-red-500 rounded-full border-2 border-black animate-ping"></div>
                  Live Flat Status
                </h2>
              </div>
              <div className="overflow-x-auto bg-white p-6">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr>
                      <th className="border-b-4 border-black py-3 px-4 font-black uppercase text-sm">Flat</th>
                      <th className="border-b-4 border-black py-3 px-4 font-black uppercase text-sm">Due</th>
                      <th className="border-b-4 border-black py-3 px-4 font-black uppercase text-sm">Total</th>
                      <th className="border-b-4 border-black py-3 px-4 font-black uppercase text-sm text-right">State</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono font-bold">
                    {(flats ?? []).slice(0,10).map((flat: any) => {
                      const invs = flat.invoices ?? [];
                      const due = invs.filter((i: any) => i.status !== 'Paid').reduce((s: number, i: any) => s + i.base_amount + i.penalty_amount, 0);
                      const allClear = due === 0;
                      return (
                        <tr key={flat.id} className="hover:bg-red-50 transition-colors group cursor-pointer">
                          <td className="border-b-2 border-dashed border-gray-300 py-4 px-4 text-lg">Flat {flat.flat_number}</td>
                          <td className="border-b-2 border-dashed border-gray-300 py-4 px-4">{invs.filter((i: any) => i.status !== 'Paid').length} MO</td>
                          <td className={`border-b-2 border-dashed border-gray-300 py-4 px-4 ${due > 0 ? 'text-red-600' : ''}`}>
                            {due > 0 ? `₹${due.toLocaleString('en-IN')}` : '—'}
                          </td>
                          <td className="border-b-2 border-dashed border-gray-300 py-4 px-4 text-right">
                            <span className={`inline-block text-white px-3 py-1 border-2 border-black rounded-md transform group-hover:scale-110 transition-transform ${allClear ? 'bg-green-500' : 'bg-red-500'}`}>
                              {allClear ? 'CLEARED' : 'ARREARS'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </NeoCard>

            {/* Expense Tracker (Bottom Row Left) */}
            <NeoCard className="lg:col-span-2 md:col-span-2" bgColor="bg-[#e0e7ff]" noPadding id="expenses">
               <div className="p-6 border-b-4 border-black bg-[#c7d2fe] flex justify-between items-center">
                <h2 className="font-black text-xl uppercase tracking-tight flex items-center gap-2">
                  <Wallet size={24} /> Expense Tracker
                </h2>
                <button className="flex items-center gap-2 bg-black text-white px-3 py-1 font-mono text-xs font-bold rounded hover:bg-gray-800 border-2 border-black">
                  <Upload size={14}/> Ledgers
                </button>
              </div>

              <div className="p-6 grid grid-cols-1 xl:grid-cols-2 gap-8 bg-white h-full">
                {/* Form */}
                <form action={async (fd: FormData) => { 'use server'; await addExpense(fd); }} className="space-y-4">
                  <h3 className="font-black uppercase text-sm border-b-2 border-black pb-2 mb-4">Log Vendor Bill</h3>
                  
                  <div className="space-y-3">
                    <NeoSelect name="category" className="py-2 text-sm" defaultValue="">
                        <option value="" disabled>Select Category</option>
                        {expenseCategories.map(cat => <option key={cat}>{cat}</option>)}
                    </NeoSelect>
                    
                    <div className="flex gap-3">
                      <div className="w-1/3">
                        <NeoInput name="amount" required type="number" placeholder="Amt (₹)" className="py-2 text-sm" />
                      </div>
                      <div className="w-2/3">
                        <NeoInput name="description" type="text" placeholder="Brief Description" className="py-2 text-sm" />
                      </div>
                    </div>

                    <div className="border-4 border-black border-dashed rounded-lg p-2 text-center relative overflow-hidden ext-sm">
                      <input name="bill" type="file" accept="image/*,application/pdf" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                      <div className="flex flex-col items-center gap-1 opacity-60 pointer-events-none py-2">
                         <FileDigit size={20} />
                         <span className="font-bold text-xs uppercase">Upload File</span>
                      </div>
                    </div>

                    <NeoButton type="submit" bgColor="bg-black" className="w-full text-white py-3 mt-2 text-sm">
                       <Plus size={18} /> POST LEDGER
                    </NeoButton>
                  </div>
                </form>

                {/* Mini Ledger */}
                <div className="border-t-4 xl:border-t-0 xl:border-l-4 border-black pt-6 xl:pt-0 xl:pl-6 flex flex-col">
                  <h3 className="font-black uppercase text-sm border-b-2 border-black pb-2 mb-4">Recent Ledgers</h3>
                  <div className="flex-1 flex flex-col">
                    {(expenses ?? []).length === 0 ? (
                      <div className="flex-1 flex flex-col justify-center items-center opacity-30 font-mono text-center pb-4">
                        <Receipt size={48} className="mb-2" />
                        <p className="font-bold uppercase tracking-widest text-sm">No Ledgers<br/>Logged Yet</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {(expenses ?? []).slice(0,4).map((exp: any) => (
                          <div key={exp.id} className="border-2 border-black p-3 bg-yellow-50 flex justify-between items-center shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                             <div>
                               <p className="font-bold text-sm leading-tight">{exp.category}</p>
                               <p className="font-mono text-xs opacity-70 truncate max-w-[120px]">{exp.description}</p>
                             </div>
                             <p className="font-black font-mono">₹{exp.amount.toLocaleString('en-IN')}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </NeoCard>

            {/* Live Transactions (Bottom Row Right) */}
            <NeoCard className="lg:col-span-2 md:col-span-2" noPadding id="transactions">
              <div className="p-6 border-b-4 border-black bg-white flex justify-between items-center">
                <h2 className="font-black text-xl uppercase tracking-tight flex items-center gap-2">
                   Live Transactions
                </h2>
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-black rounded-full"></span>
                  <span className="w-2 h-2 bg-black rounded-full"></span>
                  <span className="w-2 h-2 bg-black rounded-full"></span>
                </div>
              </div>
              
              <div className="p-6 bg-[#fafafa] h-full min-h-[300px] flex flex-col">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse whitespace-nowrap">
                    <thead>
                      <tr>
                        <th className="border-b-4 border-black py-2 px-2 font-black uppercase text-xs">Flat</th>
                        <th className="border-b-4 border-black py-2 px-2 font-black uppercase text-xs">Amt</th>
                        <th className="border-b-4 border-black py-2 px-2 font-black uppercase text-xs">Method</th>
                        <th className="border-b-4 border-black py-2 px-2 font-black uppercase text-xs text-center">Verify</th>
                      </tr>
                    </thead>
                    <tbody className="font-mono font-bold text-sm">
                      {(transactions ?? []).length === 0 ? (
                        <tr>
                          <td colSpan={4} className="text-center py-12">
                            <div className="inline-block border-2 border-dashed border-black px-6 py-4 uppercase text-gray-400 bg-white rotate-1">
                              No transactions found
                            </div>
                          </td>
                        </tr>
                      ) : (
                        (transactions ?? []).map((txn: any) => (
                           <tr key={txn.id} className="hover:bg-yellow-50">
                             <td className="border-b-2 border-dashed border-gray-300 py-3 px-2">F-{txn.invoices?.flats?.flat_number}</td>
                             <td className="border-b-2 border-dashed border-gray-300 py-3 px-2">₹{txn.amount.toLocaleString('en-IN')}</td>
                             <td className="border-b-2 border-dashed border-gray-300 py-3 px-2">
                               <span className={`px-2 py-0.5 text-xs text-white border-2 border-black rounded ${txn.method === 'Cash' ? 'bg-blue-500' : 'bg-green-500'}`}>
                                 {txn.method}
                               </span>
                             </td>
                             <td className="border-b-2 border-dashed border-gray-300 py-3 px-2 text-center">
                               <Link href={`/verify/${txn.receipt_token}`} target="_blank" className="border-2 border-black bg-white hover:bg-black hover:text-white px-2 py-1 text-xs">
                                 SCAN
                               </Link>
                             </td>
                           </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </NeoCard>

          </div>
        </div>
      </main>
    </div>
  );
}
