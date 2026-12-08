import React, { useState, useEffect } from 'react';
import {
  Repeat,
  Plus,
  CheckCircle2,
  Edit2,
  X,
} from 'lucide-react';
import { BudgetsSummary, BudgetItem } from '../../types';
import { fetchBudgets, updateBudget, createBudget } from '../../api/client';

interface BudgetsViewProps {
  hideBalances: boolean;
}

export const BudgetsView: React.FC<BudgetsViewProps> = ({ hideBalances }) => {
  const [data, setData] = useState<BudgetsSummary | null>(null);
  const [viewMode, setViewMode] = useState<'standard' | 'zero_based'>('standard');
  const [isLoading, setIsLoading] = useState(true);
  const [editItem, setEditItem] = useState<BudgetItem | null>(null);
  const [editLimit, setEditLimit] = useState('');
  const [editRollover, setEditRollover] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Add new budget modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCat, setNewCat] = useState('');
  const [newLimit, setNewLimit] = useState('');
  const [newRollover, setNewRollover] = useState(false);

  const loadBudgets = async () => {
    try {
      setIsLoading(true);
      const res = await fetchBudgets();
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadBudgets();
  }, []);

  const handleSaveBudget = async () => {
    if (!editItem) return;
    const limitNum = parseFloat(editLimit);
    if (isNaN(limitNum) || limitNum < 0) {
      alert('Please enter a valid budget amount');
      return;
    }
    setIsSaving(true);
    try {
      await updateBudget(editItem.id, {
        monthly_limit: limitNum,
        is_rollover_enabled: editRollover,
      });
      setEditItem(null);
      await loadBudgets();
    } catch (err: any) {
      alert(err.message || 'Failed to update budget');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateBudget = async () => {
    const limitNum = parseFloat(newLimit);
    if (!newCat.trim() || isNaN(limitNum) || limitNum <= 0) {
      alert('Please enter a category name and valid limit');
      return;
    }
    setIsSaving(true);
    try {
      await createBudget(newCat.trim(), limitNum, newRollover);
      setShowAddModal(false);
      setNewCat('');
      setNewLimit('');
      setNewRollover(false);
      await loadBudgets();
    } catch (err: any) {
      alert(err.message || 'Failed to create budget');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading && !data) {
    return (
      <div className="flex items-center justify-center p-12 text-neutral-400 text-xs">
        <div className="w-5 h-5 rounded-full border-2 border-accent border-t-transparent animate-spin mr-2" />
        <span>Loading budgets and rollover data...</span>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="px-4 py-3 space-y-4 pb-8 animate-in fade-in duration-200">
      {/* Header and Toggle */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-white tracking-tight">Budgets & Rollovers</h2>
          <p className="text-xs text-neutral-400">Zero-based allocation & rolling balances</p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center space-x-1 py-1.5 px-3 rounded-xl bg-accent text-white font-semibold text-xs hover:bg-accent-hover transition-all shadow-md shadow-accent/20"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New</span>
        </button>
      </div>

      {/* Mode Switcher */}
      <div className="flex items-center p-1 rounded-2xl bg-[#17171A] border border-hairline">
        <button
          onClick={() => setViewMode('standard')}
          className={`flex-1 flex items-center justify-center space-x-1.5 py-2 rounded-xl text-xs font-semibold transition-all ${
            viewMode === 'standard'
              ? 'bg-white text-black shadow-sm'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <Repeat className="w-3.5 h-3.5" />
          <span>Category Rollovers</span>
        </button>

        <button
          onClick={() => setViewMode('zero_based')}
          className={`flex-1 flex items-center justify-center space-x-1.5 py-2 rounded-xl text-xs font-semibold transition-all ${
            viewMode === 'zero_based'
              ? 'bg-white text-black shadow-sm'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Zero-Based Mode</span>
        </button>
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-surface border border-hairline p-3">
          <span className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider block mb-1">
            Budgeted
          </span>
          <p className="text-sm font-bold text-white tabular-nums">
            {hideBalances ? '••••' : `$${data.total_budgeted.toFixed(0)}`}
          </p>
        </div>

        <div className="rounded-2xl bg-surface border border-hairline p-3">
          <span className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider block mb-1">
            Spent
          </span>
          <p className="text-sm font-bold text-white tabular-nums">
            {hideBalances ? '••••' : `$${data.total_spent.toFixed(0)}`}
          </p>
        </div>

        <div className="rounded-2xl bg-surface border border-hairline p-3">
          <span className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider block mb-1">
            Remaining
          </span>
          <p className={`text-sm font-bold tabular-nums ${data.total_remaining > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {hideBalances ? '••••' : `$${data.total_remaining.toFixed(0)}`}
          </p>
        </div>
      </div>

      {/* ZERO-BASED MODE VIEW */}
      {viewMode === 'zero_based' && (
        <div className="rounded-2xl bg-surface border border-hairline p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Monthly Income Assignment
            </span>
            <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
              data.zero_based.is_balanced
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
            }`}>
              <CheckCircle2 className="w-3 h-3" />
              <span>{data.zero_based.status_label}</span>
            </span>
          </div>

          <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-400">Projected Net Monthly Income:</span>
              <span className="font-bold text-white tabular-nums">
                {hideBalances ? '••••' : `$${data.zero_based.monthly_income.toFixed(2)}`}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-400">Assigned to Expense Categories:</span>
              <span className="font-semibold text-neutral-200 tabular-nums">
                {hideBalances ? '••••' : `$${data.zero_based.category_total.toFixed(2)}`}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-400">Assigned to Savings / Investments:</span>
              <span className="font-semibold text-emerald-400 tabular-nums">
                {hideBalances ? '••••' : `$${data.zero_based.savings_allocation.toFixed(2)}`}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-400">Assigned to Debt Payoff:</span>
              <span className="font-semibold text-accent tabular-nums">
                {hideBalances ? '••••' : `$${data.zero_based.debt_allocation.toFixed(2)}`}
              </span>
            </div>
            <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs font-bold">
              <span className="text-white">Unassigned Dollars:</span>
              <span className={data.zero_based.is_balanced ? 'text-emerald-400' : 'text-amber-400'}>
                {hideBalances ? '••••' : `$${data.zero_based.unallocated_dollars.toFixed(2)}`}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-neutral-400 leading-relaxed">
            In Zero-Based Budgeting, every dollar of your paycheck is proactively allocated to living expenses, emergency savings, or debt before the month begins.
          </p>
        </div>
      )}

      {/* CATEGORY BUDGETS LIST */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
          Category Budgets & Rollovers
        </h3>

        {data.items.map((item) => {
          return (
            <div
              key={item.id}
              className="rounded-2xl bg-surface border border-hairline p-3.5 hover:border-white/15 transition-all space-y-2"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-white tracking-tight">
                      {item.category}
                    </span>
                    {item.is_rollover_enabled && (
                      <span className="px-1.5 py-0.5 rounded-full bg-accent/15 text-accent text-[9px] font-semibold border border-accent/25">
                        Rollover Enabled
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    Base: {hideBalances ? '•••' : `$${item.base_limit.toFixed(0)}`}
                    {item.is_rollover_enabled && item.rollover_amount !== 0 && (
                      <span className={item.rollover_amount > 0 ? ' text-emerald-400' : ' text-rose-400'}>
                        {' '}• Rollover: {item.rollover_amount > 0 ? '+' : ''}${item.rollover_amount.toFixed(2)}
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex items-center space-x-2">
                  <div className="text-right">
                    <span className="text-xs font-bold text-white tabular-nums">
                      {hideBalances ? '••••' : `$${item.current_spent.toFixed(2)}`}
                    </span>
                    <span className="text-[11px] text-neutral-400">
                      {' '}/ {hideBalances ? '••••' : `$${item.effective_limit.toFixed(0)}`}
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      setEditItem(item);
                      setEditLimit(item.base_limit.toString());
                      setEditRollover(item.is_rollover_enabled);
                    }}
                    className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] text-neutral-400 hover:text-white transition-colors"
                    title="Edit budget"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    item.is_over_budget
                      ? 'bg-rose-500'
                      : item.pct_used > 85
                      ? 'bg-amber-500'
                      : 'bg-accent'
                  }`}
                  style={{ width: `${Math.min(100, item.pct_used)}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[10px] text-neutral-400">
                <span>{item.pct_used}% used</span>
                <span className={item.is_over_budget ? 'text-rose-400 font-semibold' : ''}>
                  {item.is_over_budget
                    ? `Over by $${Math.abs(item.remaining).toFixed(2)}`
                    : `${hideBalances ? '•••' : `$${item.remaining.toFixed(2)}`} left`}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* EDIT BUDGET MODAL */}
      {editItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-[#17171A] border border-white/10 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-white">Adjust {editItem.category} Budget</h4>
              <button
                onClick={() => setEditItem(null)}
                className="p-1 rounded-lg text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-xs font-medium text-neutral-300 block mb-1">
                Monthly Limit ($)
              </label>
              <input
                type="number"
                step="25"
                value={editLimit}
                onChange={(e) => setEditLimit(e.target.value)}
                className="w-full rounded-xl bg-surface border border-hairline px-3 py-2.5 text-sm font-bold text-white focus:outline-none focus:border-accent"
              />
            </div>

            {/* Slider shortcut */}
            <input
              type="range"
              min="50"
              max="3000"
              step="25"
              value={parseFloat(editLimit) || 0}
              onChange={(e) => setEditLimit(e.target.value)}
              className="w-full accent-accent"
            />

            <label className="flex items-center space-x-2 text-xs text-neutral-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={editRollover}
                onChange={(e) => setEditRollover(e.target.checked)}
                className="rounded text-accent focus:ring-accent bg-black/40 border-white/20 w-4 h-4"
              />
              <span>Enable Rollover (unspent funds carry forward to next month)</span>
            </label>

            <div className="flex items-center space-x-2 pt-2">
              <button
                onClick={() => setEditItem(null)}
                className="flex-1 py-2.5 rounded-xl bg-white/[0.06] text-neutral-300 text-xs font-semibold hover:bg-white/[0.1]"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveBudget}
                disabled={isSaving}
                className="flex-1 py-2.5 rounded-xl bg-white text-black text-xs font-bold hover:bg-neutral-200 transition-all shadow-md shadow-white/10"
              >
                {isSaving ? 'Saving...' : 'Save Limit'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD CATEGORY BUDGET MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-[#17171A] border border-white/10 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-white">Add Category Budget</h4>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-xs font-medium text-neutral-300 block mb-1">
                Category Name
              </label>
              <input
                type="text"
                placeholder="e.g. Travel, Fitness, Entertainment"
                value={newCat}
                onChange={(e) => setNewCat(e.target.value)}
                className="w-full rounded-xl bg-surface border border-hairline px-3 py-2 text-xs text-white focus:outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-neutral-300 block mb-1">
                Monthly Limit ($)
              </label>
              <input
                type="number"
                step="50"
                placeholder="300.00"
                value={newLimit}
                onChange={(e) => setNewLimit(e.target.value)}
                className="w-full rounded-xl bg-surface border border-hairline px-3 py-2 text-xs text-white focus:outline-none focus:border-accent"
              />
            </div>

            <label className="flex items-center space-x-2 text-xs text-neutral-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={newRollover}
                onChange={(e) => setNewRollover(e.target.checked)}
                className="rounded text-accent focus:ring-accent bg-black/40 border-white/20 w-4 h-4"
              />
              <span>Enable Rollover for this category</span>
            </label>

            <div className="flex items-center space-x-2 pt-2">
              <button
                onClick={() => setShowAddModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/[0.06] text-neutral-300 text-xs font-semibold hover:bg-white/[0.1]"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateBudget}
                disabled={isSaving}
                className="flex-1 py-2.5 rounded-xl bg-white text-black text-xs font-bold hover:bg-neutral-200 transition-all shadow-md shadow-white/10"
              >
                {isSaving ? 'Creating...' : 'Create Budget'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
