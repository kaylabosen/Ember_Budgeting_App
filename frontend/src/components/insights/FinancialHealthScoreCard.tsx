import React, { useState } from 'react';
import { HelpCircle, Info, Activity } from 'lucide-react';
import { FinancialHealthScore } from '../../types';

interface FinancialHealthScoreCardProps {
  data: FinancialHealthScore;
}

export const FinancialHealthScoreCard: React.FC<FinancialHealthScoreCardProps> = ({
  data,
}) => {
  const [showBreakdown, setShowBreakdown] = useState(false);

  const pillarsList = [
    { key: 'savings_rate', name: 'Savings Rate', data: data.pillars.savings_rate },
    { key: 'debt_to_income', name: 'Debt Burden', data: data.pillars.debt_to_income },
    { key: 'emergency_runway', name: 'Emergency Runway', data: data.pillars.emergency_runway },
    { key: 'budget_adherence', name: 'Budget Adherence', data: data.pillars.budget_adherence },
  ];

  return (
    <div className="rounded-card bg-surface border border-hairline p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="p-1.5 rounded-lg bg-accent/15 text-accent">
            <Activity className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Financial Health Score
          </span>
        </div>

        <button
          onClick={() => setShowBreakdown(!showBreakdown)}
          className="flex items-center space-x-1 text-[11px] text-neutral-400 hover:text-white transition-colors"
        >
          <span>Score Breakdown</span>
          <HelpCircle className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Big Score Meter */}
      <div className="flex items-center justify-between p-3 rounded-2xl bg-black/40 border border-white/5">
        <div className="flex items-baseline space-x-2">
          <span
            className="text-4xl font-extrabold tabular-nums tracking-tight"
            style={{ color: data.tier_color }}
          >
            {data.score}
          </span>
          <span className="text-xs text-neutral-400">/ 100</span>
          <span
            className="px-2 py-0.5 rounded-full text-[10px] font-bold border ml-2"
            style={{
              backgroundColor: `${data.tier_color}15`,
              color: data.tier_color,
              borderColor: `${data.tier_color}30`,
            }}
          >
            {data.tier}
          </span>
        </div>

        <div className="text-right text-[11px] text-neutral-400">
          <p>{data.runway_analysis.runway_months} Mos Runway</p>
          <p className="text-[10px] text-emerald-400">4 Balanced Pillars</p>
        </div>
      </div>

      {/* 4 Pillars Mini-Bars */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        {pillarsList.map((p) => {
          const pct = Math.round((p.data.score / p.data.max) * 100);
          return (
            <div key={p.key} className="p-2.5 rounded-xl bg-black/20 border border-white/[0.04] space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-neutral-300 font-medium">{p.name}</span>
                <span className="text-white font-bold tabular-nums">
                  {p.data.score}/{p.data.max}
                </span>
              </div>
              <div className="w-full h-1 rounded-full bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full rounded-full bg-accent"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="text-[9px] text-neutral-400 truncate">{p.data.label}</p>
            </div>
          );
        })}
      </div>

      {/* Transparent Formula Breakdown Drawer */}
      {showBreakdown && (
        <div className="mt-3 pt-3 border-t border-white/[0.08] text-xs text-neutral-300 space-y-2 bg-black/30 rounded-xl p-3">
          <p className="font-semibold text-accent flex items-center space-x-1">
            <Info className="w-3.5 h-3.5" />
            <span>How Ember Computes Your Score (100% Transparent):</span>
          </p>
          <div className="space-y-1.5 text-[11px] text-neutral-300">
            <p><span className="text-white font-semibold">1. Savings Rate (25 pts):</span> 20%+ savings awards full 25 pts. (Your rate: {data.pillars.savings_rate.value_pct}%).</p>
            <p><span className="text-white font-semibold">2. Debt-to-Income (25 pts):</span> DTI under 10% awards full 25 pts. (Your DTI: {data.pillars.debt_to_income.value_pct}%).</p>
            <p><span className="text-white font-semibold">3. Emergency Runway (25 pts):</span> 6.0+ months of liquid cash awards full 25 pts. (Your runway: {data.runway_analysis.runway_months} months).</p>
            <p><span className="text-white font-semibold">4. Budget Adherence (25 pts):</span> Remaining within category budget limits awards full 25 pts.</p>
          </div>
        </div>
      )}
    </div>
  );
};
