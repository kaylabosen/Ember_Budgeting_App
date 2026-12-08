import React from 'react';
import { ArrowDown, ArrowUp, Wallet } from 'lucide-react';

interface QuickMetricsProps {
  totalCash: number;
  totalDebt: number;
  mtdSpending: number;
  monthlyBudget: number;
  budgetUsedPct: number;
  hideBalances: boolean;
}

export const QuickMetrics: React.FC<QuickMetricsProps> = ({
  totalCash,
  totalDebt,
  mtdSpending,
  monthlyBudget,
  budgetUsedPct,
  hideBalances,
}) => {
  const formatCur = (val: number) =>
    hideBalances
      ? '••••••'
      : new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
          maximumFractionDigits: 0,
        }).format(val);

  return (
    <div className="px-4 py-2 space-y-3">
      {/* Cash vs Debt dual card */}
      <div className="grid grid-cols-2 gap-3">
        {/* Cash */}
        <div className="rounded-2xl bg-surface border border-hairline p-3.5">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider">
              Liquid Cash
            </span>
            <div className="w-5 h-5 rounded-full bg-emerald-500/10 flex items-center justify-center">
              <ArrowDown className="w-3 h-3 text-emerald-400" />
            </div>
          </div>
          <p className="text-lg font-bold text-white tabular-nums">
            {formatCur(totalCash)}
          </p>
          <p className="text-[10px] text-neutral-400 mt-0.5">Checking + HYSA</p>
        </div>

        {/* Debt */}
        <div className="rounded-2xl bg-surface border border-hairline p-3.5">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider">
              Current Debt
            </span>
            <div className="w-5 h-5 rounded-full bg-rose-500/10 flex items-center justify-center">
              <ArrowUp className="w-3 h-3 text-rose-400" />
            </div>
          </div>
          <p className="text-lg font-bold text-white tabular-nums">
            {formatCur(totalDebt)}
          </p>
          <p className="text-[10px] text-neutral-400 mt-0.5">Credit balance</p>
        </div>
      </div>

      {/* MTD Spending vs Monthly Budget */}
      <div className="rounded-card bg-surface border border-hairline p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2">
            <Wallet className="w-4 h-4 text-accent" />
            <span className="text-xs font-semibold text-neutral-300">
              Month-to-Date Spending
            </span>
          </div>
          <span className="text-xs font-semibold text-white tabular-nums">
            {formatCur(mtdSpending)}
            <span className="text-neutral-400 font-normal"> / {formatCur(monthlyBudget)}</span>
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2 rounded-full bg-white/[0.06] overflow-hidden mb-2">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              budgetUsedPct > 90
                ? 'bg-rose-500'
                : budgetUsedPct > 75
                ? 'bg-amber-500'
                : 'bg-accent'
            }`}
            style={{ width: `${Math.min(100, budgetUsedPct)}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] text-neutral-400">
          <span>{budgetUsedPct}% of budget spent</span>
          <span>
            {formatCur(Math.max(0, monthlyBudget - mtdSpending))} remaining
          </span>
        </div>
      </div>
    </div>
  );
};
