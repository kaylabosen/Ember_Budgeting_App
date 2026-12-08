import React, { useState } from 'react';
import { Sparkles, Info, HelpCircle } from 'lucide-react';

interface SafeToSpendProps {
  safeToSpendToday: number;
  daysToNextInflow: number;
  hideBalances: boolean;
}

export const SafeToSpend: React.FC<SafeToSpendProps> = ({
  safeToSpendToday,
  daysToNextInflow,
  hideBalances,
}) => {
  const [showFormula, setShowFormula] = useState(false);

  const formattedAmount = hideBalances
    ? '••••'
    : `$${safeToSpendToday.toFixed(2)}`;

  return (
    <div className="px-4 py-2">
      <div className="rounded-card bg-surface border border-hairline p-4 transition-all hover:border-white/15">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2">
            <div className="p-1.5 rounded-lg bg-accent/15 text-accent">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Safe To Spend Today
            </span>
          </div>

          <button
            onClick={() => setShowFormula(!showFormula)}
            className="flex items-center space-x-1 text-[11px] text-neutral-400 hover:text-white transition-colors"
          >
            <span>Math</span>
            <HelpCircle className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-baseline justify-between">
          <div>
            <span className="text-3xl font-extrabold tabular-nums tracking-tight text-white">
              {formattedAmount}
            </span>
            <span className="text-xs text-neutral-400 ml-1.5">/ today</span>
          </div>

          <div className="text-right">
            <span className="inline-block px-2.5 py-1 rounded-full bg-white/[0.06] text-[11px] font-medium text-neutral-300 border border-white/[0.08]">
              {daysToNextInflow}d until paycheck
            </span>
          </div>
        </div>

        {/* Plain-English Mathematical Explanation Panel */}
        {showFormula && (
          <div className="mt-3 pt-3 border-t border-white/[0.08] text-xs text-neutral-300 space-y-1.5 bg-black/30 rounded-xl p-3">
            <p className="font-semibold text-accent flex items-center space-x-1">
              <Info className="w-3.5 h-3.5" />
              <span>How Ember calculates Safe to Spend:</span>
            </p>
            <p className="text-neutral-400 font-mono text-[11px] bg-black/40 p-2 rounded-lg border border-white/5">
              (Checking Balance - Scheduled Bills Next {daysToNextInflow}d - Safety Buffer $200) ÷ {daysToNextInflow} Days
            </p>
            <p className="text-[11px] text-neutral-400">
              Unlike Rocket Money's static discretionary allowance, Ember models your scheduled bills and payroll timing so you never accidentally overdraw before payday.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
