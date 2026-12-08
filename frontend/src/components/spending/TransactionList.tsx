import React, { useState } from 'react';
import {
  Search,
  AlertTriangle,
  Scissors,
  X,
  Edit2,
} from 'lucide-react';
import { Transaction } from '../../types';
import { recategorizeTransaction, splitTransaction } from '../../api/client';

interface TransactionListProps {
  transactions: Transaction[];
  categories: string[];
  hideBalances: boolean;
  onRefresh: () => void;
}

export const TransactionList: React.FC<TransactionListProps> = ({
  transactions,
  categories,
  hideBalances,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Recategorize modal state
  const [recatModalTx, setRecatModalTx] = useState<Transaction | null>(null);
  const [newCategory, setNewCategory] = useState('');
  const [applyToAll, setApplyToAll] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  // Split modal state
  const [splitModalTx, setSplitModalTx] = useState<Transaction | null>(null);
  const [split1Cat, setSplit1Cat] = useState('');
  const [split1Amt, setSplit1Amt] = useState('');
  const [split2Cat, setSplit2Cat] = useState('');
  const [split2Amt, setSplit2Amt] = useState('');
  const [splitError, setSplitError] = useState('');

  // Filter transactions
  const filtered = transactions.filter((t) => {
    const matchesSearch =
      t.merchant.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.notes && t.notes.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCat =
      selectedCategory === 'All' || t.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  const handleRecategorizeSubmit = async () => {
    if (!recatModalTx || !newCategory) return;
    setIsUpdating(true);
    try {
      await recategorizeTransaction(recatModalTx.id, newCategory, applyToAll);
      setRecatModalTx(null);
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Recategorization failed');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSplitSubmit = async () => {
    if (!splitModalTx) return;
    const a1 = parseFloat(split1Amt);
    const a2 = parseFloat(split2Amt);
    const targetAbs = Math.abs(splitModalTx.amount);

    if (isNaN(a1) || isNaN(a2)) {
      setSplitError('Please enter valid numeric amounts for both splits.');
      return;
    }

    if (Math.abs(a1 + a2 - targetAbs) > 0.01) {
      setSplitError(`Split sum ($${(a1 + a2).toFixed(2)}) must equal total ($${targetAbs.toFixed(2)})`);
      return;
    }

    setIsUpdating(true);
    try {
      const sign = splitModalTx.amount < 0 ? -1 : 1;
      await splitTransaction(splitModalTx.id, [
        { category: split1Cat, amount: sign * a1 },
        { category: split2Cat, amount: sign * a2 },
      ]);
      setSplitModalTx(null);
      onRefresh();
    } catch (err: any) {
      setSplitError(err.message || 'Splitting failed');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Search & Filter Header */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search merchant, notes, or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-2xl bg-surface border border-hairline pl-10 pr-4 py-2.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-accent/60 transition-colors"
          />
        </div>

        {/* Category Pills Bar */}
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
          {['All', ...categories].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl font-medium shrink-0 transition-all ${
                selectedCategory === cat
                  ? 'bg-white text-black shadow-sm font-semibold'
                  : 'bg-surface border border-hairline text-neutral-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Transactions List */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-surface border border-hairline p-8 text-center text-xs text-neutral-400">
            No transactions found matching your criteria.
          </div>
        ) : (
          filtered.map((t) => {
            const isIncome = t.amount > 0;
            return (
              <div
                key={t.id}
                className={`rounded-2xl bg-surface border p-3.5 transition-all ${
                  t.is_anomaly
                    ? 'border-amber-500/40 bg-amber-500/[0.04]'
                    : 'border-hairline hover:border-white/15'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-bold text-xs ${
                        isIncome
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-white/[0.04] text-neutral-300'
                      }`}
                    >
                      {isIncome ? 'IN' : t.merchant.slice(0, 2).toUpperCase()}
                    </div>

                    <div>
                      <div className="flex items-center space-x-1.5 flex-wrap">
                        <span className="text-xs font-semibold text-white tracking-tight">
                          {t.merchant}
                        </span>
                        {t.is_anomaly && (
                          <span
                            className="inline-flex items-center space-x-0.5 px-1.5 py-0.2 rounded-full bg-amber-500/15 text-amber-400 text-[9px] font-semibold border border-amber-500/30"
                            title={t.anomaly_reason || ''}
                          >
                            <AlertTriangle className="w-2.5 h-2.5" />
                            <span>Anomaly Flag</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center space-x-2 text-[11px] text-neutral-400 mt-0.5">
                        <span className="font-medium text-neutral-300">{t.category}</span>
                        <span>•</span>
                        <span>{t.date}</span>
                      </div>

                      {t.is_anomaly && t.anomaly_reason && (
                        <p className="text-[11px] text-amber-300/90 mt-1 font-medium bg-amber-500/10 p-1.5 rounded-lg border border-amber-500/20">
                          {t.anomaly_reason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={`text-xs font-bold tabular-nums ${
                        isIncome ? 'text-emerald-400' : 'text-white'
                      }`}
                    >
                      {hideBalances
                        ? '••••'
                        : isIncome
                        ? `+$${t.amount.toFixed(2)}`
                        : `-$${Math.abs(t.amount).toFixed(2)}`}
                    </p>

                    {/* Quick Action Buttons */}
                    <div className="flex items-center justify-end space-x-1.5 mt-2">
                      <button
                        onClick={() => {
                          setRecatModalTx(t);
                          setNewCategory(t.category);
                          setApplyToAll(false);
                        }}
                        className="p-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] text-neutral-400 hover:text-white text-[10px] flex items-center space-x-1 px-1.5 border border-white/5"
                        title="Re-categorize"
                      >
                        <Edit2 className="w-2.5 h-2.5" />
                        <span>Edit</span>
                      </button>

                      <button
                        onClick={() => {
                          setSplitModalTx(t);
                          const half = (Math.abs(t.amount) / 2).toFixed(2);
                          setSplit1Cat(t.category);
                          setSplit1Amt(half);
                          setSplit2Cat('Shopping');
                          setSplit2Amt(half);
                          setSplitError('');
                        }}
                        className="p-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] text-neutral-400 hover:text-white text-[10px] flex items-center space-x-1 px-1.5 border border-white/5"
                        title="Split transaction"
                      >
                        <Scissors className="w-2.5 h-2.5" />
                        <span>Split</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Recategorize Modal */}
      {recatModalTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-[#17171A] border border-white/10 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-white">Re-categorize Transaction</h4>
              <button
                onClick={() => setRecatModalTx(null)}
                className="p-1 rounded-lg text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-black/40 p-3 rounded-2xl border border-white/5 text-xs">
              <p className="text-neutral-400">Merchant:</p>
              <p className="font-semibold text-white text-sm">{recatModalTx.merchant}</p>
              <p className="text-neutral-400 mt-1">
                Amount: ${Math.abs(recatModalTx.amount).toFixed(2)}
              </p>
            </div>

            <div>
              <label className="text-xs font-medium text-neutral-300 block mb-1">
                Select New Category
              </label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full rounded-xl bg-surface border border-hairline px-3 py-2 text-xs text-white focus:outline-none focus:border-accent"
              >
                {categories.map((c) => (
                  <option key={c} value={c} className="bg-[#17171A]">
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center space-x-2 text-xs text-neutral-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={applyToAll}
                onChange={(e) => setApplyToAll(e.target.checked)}
                className="rounded text-accent focus:ring-accent bg-black/40 border-white/20 w-4 h-4"
              />
              <span>Apply to all matching transactions from "{recatModalTx.merchant}"</span>
            </label>

            <div className="flex items-center space-x-2 pt-2">
              <button
                onClick={() => setRecatModalTx(null)}
                className="flex-1 py-2.5 rounded-xl bg-white/[0.06] text-neutral-300 text-xs font-semibold hover:bg-white/[0.1]"
              >
                Cancel
              </button>
              <button
                onClick={handleRecategorizeSubmit}
                disabled={isUpdating}
                className="flex-1 py-2.5 rounded-xl bg-white text-black text-xs font-bold hover:bg-neutral-200 transition-all shadow-md shadow-white/10"
              >
                {isUpdating ? 'Saving...' : 'Save Category'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Split Transaction Modal */}
      {splitModalTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-[#17171A] border border-white/10 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-white flex items-center space-x-1.5">
                <Scissors className="w-4 h-4 text-accent" />
                <span>Split Transaction</span>
              </h4>
              <button
                onClick={() => setSplitModalTx(null)}
                className="p-1 rounded-lg text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-neutral-400">
              Total charge: <span className="text-white font-bold">${Math.abs(splitModalTx.amount).toFixed(2)}</span> at {splitModalTx.merchant}
            </p>

            {splitError && (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-medium">
                {splitError}
              </div>
            )}

            {/* Split 1 */}
            <div className="p-3 rounded-2xl bg-black/30 border border-white/5 space-y-2">
              <span className="text-[11px] font-semibold text-accent uppercase tracking-wider">
                Part 1
              </span>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={split1Cat}
                  onChange={(e) => setSplit1Cat(e.target.value)}
                  className="rounded-xl bg-surface border border-hairline px-2 py-2 text-xs text-white"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input
                  type="number"
                  step="0.01"
                  value={split1Amt}
                  onChange={(e) => setSplit1Amt(e.target.value)}
                  className="rounded-xl bg-surface border border-hairline px-3 py-2 text-xs text-white"
                  placeholder="Amount"
                />
              </div>
            </div>

            {/* Split 2 */}
            <div className="p-3 rounded-2xl bg-black/30 border border-white/5 space-y-2">
              <span className="text-[11px] font-semibold text-accent uppercase tracking-wider">
                Part 2
              </span>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={split2Cat}
                  onChange={(e) => setSplit2Cat(e.target.value)}
                  className="rounded-xl bg-surface border border-hairline px-2 py-2 text-xs text-white"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input
                  type="number"
                  step="0.01"
                  value={split2Amt}
                  onChange={(e) => setSplit2Amt(e.target.value)}
                  className="rounded-xl bg-surface border border-hairline px-3 py-2 text-xs text-white"
                  placeholder="Amount"
                />
              </div>
            </div>

            <div className="flex items-center space-x-2 pt-2">
              <button
                onClick={() => setSplitModalTx(null)}
                className="flex-1 py-2.5 rounded-xl bg-white/[0.06] text-neutral-300 text-xs font-semibold hover:bg-white/[0.1]"
              >
                Cancel
              </button>
              <button
                onClick={handleSplitSubmit}
                disabled={isUpdating}
                className="flex-1 py-2.5 rounded-xl bg-white text-black text-xs font-bold hover:bg-neutral-200 transition-all shadow-md shadow-white/10"
              >
                {isUpdating ? 'Splitting...' : 'Confirm Split'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
