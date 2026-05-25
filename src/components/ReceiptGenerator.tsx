'use client';

import { useState } from 'react';
import type { Transaction } from '@/types';
import { FileText, Download, QrCode, X, Receipt, MoreHorizontal } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { NeoCard, NeoButton, BORDER } from '@/components/NeoComponents';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

interface Props { transactions: Transaction[]; flatNumber: string; }

export default function ReceiptGenerator({ transactions, flatNumber }: Props) {
  const [selected, setSelected] = useState<Transaction | null>(null);

  async function downloadPdf(txn: Transaction) {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

    const verifyUrl = `${process.env.NEXT_PUBLIC_APP_URL}/verify/${txn.receipt_token}`;

    doc.setFillColor(255, 214, 0); // Neo yellow
    doc.rect(0, 0, 210, 45, 'F');
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(26);
    doc.setFont('helvetica', 'bold');
    doc.text('MAINTENANCE RECEIPT', 20, 25);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('Zero-Trust Architecture | Fully verifiable', 20, 35);
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(1.5);
    doc.line(0, 45, 210, 45);

    doc.setTextColor(0, 0, 0);
    const fields = [
      ['Flat Number',     flatNumber],
      ['Receipt Token',   txn.receipt_token],
      ['Payment Method',  txn.method.toUpperCase()],
      ['Amount Paid',     `INR ${txn.amount.toLocaleString('en-IN')}`],
      ['Date',            new Date(txn.timestamp).toLocaleString('en-IN')],
      ...(txn.razorpay_payment_id ? [['Gateway ID', txn.razorpay_payment_id]] : []),
    ];

    let y = 65;
    fields.forEach(([label, value]) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(label.toUpperCase(), 20, y);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(13);
      doc.text(value, 20, y + 7);
      y += 20;
    });

    doc.setFillColor(242, 242, 242);
    doc.rect(20, y, 170, 40, 'F');
    doc.rect(20, y, 170, 40, 'D'); // border
    
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Verification Required:', 25, y + 10);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('Scan the portal QR or visit:', 25, y + 18);
    doc.text(verifyUrl, 25, y + 26);
    
    doc.setFontSize(9);
    doc.text('Generated completely autonomously. Manipulations invalidate the vault token.', 20, 280);

    doc.save(`Receipt_${flatNumber}_${txn.receipt_token.slice(0, 8)}.pdf`);
  }

  return (
    <>
      <NeoCard 
        headerTitle="Global Ledger Stream" 
        headerAction={<MoreHorizontal size={20} />}
        noPadding
      >
        <div className="flex flex-col h-full bg-white">
          <div className="overflow-x-auto border-b-[3px] border-black">
            <table className="w-full text-left border-collapse">
              <thead className="bg-gray-50">
                <tr>
                  <th className="py-2.5 px-4 font-black uppercase text-[10px] tracking-wider border-r-[3px] border-black text-center">Cycle</th>
                  <th className="py-2.5 px-4 font-black uppercase text-[10px] tracking-wider border-r-[3px] border-black">Amt</th>
                  <th className="py-2.5 px-4 font-black uppercase text-[10px] tracking-wider border-r-[3px] border-black">Method</th>
                  <th className="py-2.5 px-4 font-black uppercase text-[10px] tracking-wider border-r-[3px] border-black">Date</th>
                  <th className="py-2.5 px-4 font-black uppercase text-[10px] tracking-wider text-right">Docs</th>
                </tr>
              </thead>
              <tbody className="font-mono text-sm font-bold">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <div className="flex-1 min-h-[200px] flex items-center justify-center p-6 bg-[#fafafa]">
                        <div className="border-[2px] border-dashed border-gray-400 px-6 py-3 font-mono font-bold text-xs uppercase tracking-widest text-gray-400 bg-white shadow-sm">
                          No Transactions Found
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  transactions.map((txn) => (
                    <tr key={txn.id} className="hover:bg-gray-100 border-b-[3px] border-gray-100 last:border-b-0">
                      <td className="py-3 px-4 border-r-[3px] border-gray-100 text-center">
                        {txn.invoices ? `${MONTHS[txn.invoices.month - 1]} ${txn.invoices.year.toString().slice(2)}` : '—'}
                      </td>
                      <td className="py-3 px-4 border-r-[3px] border-gray-100 text-lg">₹{txn.amount.toLocaleString('en-IN')}</td>
                      <td className="py-3 px-4 border-r-[3px] border-gray-100">
                        <span className={`inline-flex items-center justify-center text-white px-2 py-0.5 border-[2px] border-black rounded shadow-[2px_2px_0px_0px_#000] font-sans font-black text-[10px] uppercase tracking-wider ${txn.method === 'Cash' ? 'bg-[#3b82f6]' : 'bg-[#22c55e]'}`}>
                          {txn.method}
                        </span>
                      </td>
                      <td className="py-3 px-4 border-r-[3px] border-gray-100 text-xs text-gray-500">{new Date(txn.timestamp).toLocaleDateString('en-IN')}</td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => setSelected(txn)} className="p-1.5 border-[2px] border-black hover:bg-[#ffcc00] transition-colors shadow-[2px_2px_0_0_#000] rounded">
                            <QrCode size={14} />
                          </button>
                          <button onClick={() => downloadPdf(txn)} className="p-1.5 border-[2px] border-black bg-black text-white hover:opacity-80 transition-opacity shadow-[2px_2px_0_0_#000] rounded">
                            <Download size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </NeoCard>

      {/* QR Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={() => setSelected(null)}>
          <div className={`bg-white p-6 pb-8 max-w-sm w-full ${BORDER} shadow-[12px_12px_0px_#ffcc00]`} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6 border-b-[3px] border-black pb-3">
              <h3 className="text-xl font-black uppercase tracking-tight">Vault Scanner</h3>
              <button onClick={() => setSelected(null)} className="p-1 border-[2px] border-black hover:bg-red-500 hover:text-white transition-colors rounded shadow-[2px_2px_0_0_#000]">
                <X size={16} strokeWidth={3} />
              </button>
            </div>
            
            <div className={`flex justify-center p-6 bg-white mb-6 ${BORDER} shadow-[4px_4px_0_0_#000]`}>
              <QRCodeCanvas
                value={`${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/verify/${selected.receipt_token}`}
                size={200}
                level="H"
              />
            </div>
            
            <div className={`mb-6 p-4 border-[2px] border-dashed border-gray-400 text-center bg-gray-50`}>
              <p className="text-[10px] font-black uppercase tracking-widest mb-1 text-gray-500">Token Segment</p>
              <p className="font-mono font-bold text-xs truncate bg-white px-2 py-1 border-[2px] border-black">{selected.receipt_token}</p>
            </div>

            <NeoButton bgColor="bg-[#4ade80]" className="w-full text-sm" onClick={() => downloadPdf(selected)}>
              <Download size={16} strokeWidth={3} /> FULL PDF RECORD
            </NeoButton>
          </div>
        </div>
      )}
    </>
  );
}
