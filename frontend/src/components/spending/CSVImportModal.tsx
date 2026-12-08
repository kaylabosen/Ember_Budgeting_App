import React, { useState } from 'react';
import { Upload, X, Check, AlertCircle } from 'lucide-react';
import { importCSV } from '../../api/client';
import { Account } from '../../types';

interface CSVImportModalProps {
  accounts: Account[];
  onClose: () => void;
  onSuccess: () => void;
}

const DEFAULT_SAMPLE_CSV = `Date,Merchant,Amount,Category
2026-11-12,Trader Joe's,-74.50,Groceries
2026-11-14,Blue Bottle Coffee,-6.50,Dining
2026-11-15,Uber *Trip,-24.10,Transportation
2026-11-16,Best Buy Electronic Gear,-129.99,Shopping
2026-11-18,Acme Tech Consulting Inflow,1200.00,Income`;

export const CSVImportModal: React.FC<CSVImportModalProps> = ({
  accounts,
  onClose,
  onSuccess,
}) => {
  const [selectedAccountId, setSelectedAccountId] = useState(
    accounts[0]?.id || 1
  );
  const [csvText, setCsvText] = useState(DEFAULT_SAMPLE_CSV);
  const [dateCol, setDateCol] = useState('Date');
  const [merchantCol, setMerchantCol] = useState('Merchant');
  const [amountCol, setAmountCol] = useState('Amount');
  const [categoryCol, setCategoryCol] = useState('Category');
  const [isImporting, setIsImporting] = useState(false);
  const [resultMsg, setResultMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleImport = async () => {
    if (!csvText.trim()) {
      setResultMsg({ type: 'error', text: 'Please paste CSV content' });
      return;
    }
    setIsImporting(true);
    setResultMsg(null);
    try {
      const res = await importCSV({
        account_id: selectedAccountId,
        date_col: dateCol,
        merchant_col: merchantCol,
        amount_col: amountCol,
        category_col: categoryCol,
        csv_text: csvText,
      });

      if (res.success) {
        setResultMsg({
          type: 'success',
          text: `Imported ${res.imported_count} transactions successfully!`,
        });
        setTimeout(() => {
          onSuccess();
          onClose();
        }, 1200);
      }
    } catch (err: any) {
      setResultMsg({ type: 'error', text: err.message || 'Import failed' });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl bg-[#17171A] border border-white/10 p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Upload className="w-4 h-4 text-accent" />
            <h4 className="text-sm font-bold text-white">Import Transactions (CSV)</h4>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-neutral-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {resultMsg && (
          <div
            className={`p-3 rounded-xl text-xs font-semibold flex items-center space-x-2 ${
              resultMsg.type === 'success'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
            }`}
          >
            {resultMsg.type === 'success' ? (
              <Check className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            <span>{resultMsg.text}</span>
          </div>
        )}

        {/* Target Account */}
        <div>
          <label className="text-xs font-medium text-neutral-300 block mb-1">
            Target Account
          </label>
          <select
            value={selectedAccountId}
            onChange={(e) => setSelectedAccountId(Number(e.target.value))}
            className="w-full rounded-xl bg-surface border border-hairline px-3 py-2 text-xs text-white"
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.masked_number})
              </option>
            ))}
          </select>
        </div>

        {/* Column Mapping Inputs */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <label className="text-[10px] text-neutral-400 block mb-0.5">Date Column</label>
            <input
              type="text"
              value={dateCol}
              onChange={(e) => setDateCol(e.target.value)}
              className="w-full rounded-lg bg-surface border border-hairline px-2.5 py-1.5 text-xs text-white"
            />
          </div>
          <div>
            <label className="text-[10px] text-neutral-400 block mb-0.5">Merchant Column</label>
            <input
              type="text"
              value={merchantCol}
              onChange={(e) => setMerchantCol(e.target.value)}
              className="w-full rounded-lg bg-surface border border-hairline px-2.5 py-1.5 text-xs text-white"
            />
          </div>
          <div>
            <label className="text-[10px] text-neutral-400 block mb-0.5">Amount Column</label>
            <input
              type="text"
              value={amountCol}
              onChange={(e) => setAmountCol(e.target.value)}
              className="w-full rounded-lg bg-surface border border-hairline px-2.5 py-1.5 text-xs text-white"
            />
          </div>
          <div>
            <label className="text-[10px] text-neutral-400 block mb-0.5">Category Column</label>
            <input
              type="text"
              value={categoryCol}
              onChange={(e) => setCategoryCol(e.target.value)}
              className="w-full rounded-lg bg-surface border border-hairline px-2.5 py-1.5 text-xs text-white"
            />
          </div>
        </div>

        {/* CSV Text Area */}
        <div>
          <label className="text-xs font-medium text-neutral-300 block mb-1">
            CSV Data (Header + Rows)
          </label>
          <textarea
            rows={5}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full font-mono text-[11px] rounded-xl bg-black/40 border border-hairline p-2.5 text-neutral-200 focus:outline-none focus:border-accent"
          />
        </div>

        <div className="flex items-center space-x-2 pt-2">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl bg-white/[0.06] text-neutral-300 text-xs font-semibold hover:bg-white/[0.1]"
          >
            Cancel
          </button>
          <button
            onClick={handleImport}
            disabled={isImporting}
            className="flex-1 py-2.5 rounded-xl bg-white text-black text-xs font-bold hover:bg-neutral-200 transition-all shadow-md shadow-white/10"
          >
            {isImporting ? 'Importing...' : 'Upload & Import'}
          </button>
        </div>
      </div>
    </div>
  );
};
