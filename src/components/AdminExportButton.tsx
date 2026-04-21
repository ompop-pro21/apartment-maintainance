'use client';
import { Download } from 'lucide-react';
import { NeoButton } from './NeoComponents';

export default function AdminExportButton({ transactions }: { transactions: unknown[] }) {
  return (
    <NeoButton
      bgColor="bg-[#33cc33]"
      className="py-2 text-sm"
      onClick={async () => {
        const XLSX = await import('xlsx');
        const ws   = XLSX.utils.json_to_sheet(transactions);
        const wb   = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Transactions');
        XLSX.writeFile(wb, `Society_Transactions_${Date.now()}.xlsx`);
      }}
    >
      <Download size={18} />
      CSV Download
    </NeoButton>
  );
}
