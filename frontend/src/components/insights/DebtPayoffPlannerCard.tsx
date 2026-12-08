import React, { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { HelpCircle, Info, Zap, Flame, Clock } from 'lucide-react';
import { DebtPayoffComparison } from '../../types';

interface DebtPayoffPlannerCardProps {
  data: DebtPayoffComparison;
  extraPayment: number;
  hideBalances: boolean;
}

export const DebtPayoffPlannerCard: React.FC<DebtPayoffPlannerCardProps> = ({
  data,
  extraPayment,
  hideBalances,
}) => {
  const [selectedStrategy, setSelectedStrategy] = useState<'avalanche' | 'snowball' | 'minimum_only'>('avalanche');
  const [showFormula, setShowFormula] = useState(false);

  const formatCur = (val: number) =>
    hideBalances
      ? '••••'
      : `$${Math.round(val).toLocaleString()}`;

  return (
    <div className="rounded-card bg-surface border border-hairline p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Debt Payoff Strategy Planner
          </span>
          <div className="flex items-center space-x-2 mt-0.5">
            <span className="text-xs text-neutral-300">Avalanche saves:</span>
            <span className="text-sm font-bold text-emerald-400 tabular-nums">
              {formatCur(data.interest_saved_avalanche)} in interest
            </span>
          </div>
        </div>

        <button
          onClick={() => setShowFormula(!showFormula)}
          className="flex items-center space-x-1 text-[11px] text-neutral-400 hover:text-white transition-colors"
        >
          <span>Methodology</span>
          <HelpCircle className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 3 Strategy Pill Cards */}
      <div className="grid grid-cols-3 gap-2">
        {/* Avalanche */}
        <button
          onClick={() => setSelectedStrategy('avalanche')}
          className={`p-2.5 rounded-2xl text-left transition-all border ${
            selectedStrategy === 'avalanche'
              ? 'bg-accent/15 border-accent shadow-sm'
              : 'bg-black/20 border-white/5 hover:border-white/10'
          }`}
        >
          <div className="flex items-center space-x-1 text-accent mb-1">
            <Zap className="w-3.5 h-3.5" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Avalanche</span>
          </div>
          <p className="text-xs font-bold text-white tabular-nums">
            {data.avalanche.payoff_months} Mos
          </p>
          <p className="text-[10px] text-neutral-400">
            Interest: {formatCur(data.avalanche.total_interest)}
          </p>
        </button>

        {/* Snowball */}
        <button
          onClick={() => setSelectedStrategy('snowball')}
          className={`p-2.5 rounded-2xl text-left transition-all border ${
            selectedStrategy === 'snowball'
              ? 'bg-accent/15 border-accent shadow-sm'
              : 'bg-black/20 border-white/5 hover:border-white/10'
          }`}
        >
          <div className="flex items-center space-x-1 text-neutral-300 mb-1">
            <Flame className="w-3.5 h-3.5" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Snowball</span>
          </div>
          <p className="text-xs font-bold text-white tabular-nums">
            {data.snowball.payoff_months} Mos
          </p>
          <p className="text-[10px] text-neutral-400">
            Interest: {formatCur(data.snowball.total_interest)}
          </p>
        </button>

        {/* Minimum Only */}
        <button
          onClick={() => setSelectedStrategy('minimum_only')}
          className={`p-2.5 rounded-2xl text-left transition-all border ${
            selectedStrategy === 'minimum_only'
              ? 'bg-accent/15 border-accent shadow-sm'
              : 'bg-black/20 border-white/5 hover:border-white/10'
          }`}
        >
          <div className="flex items-center space-x-1 text-neutral-400 mb-1">
            <Clock className="w-3.5 h-3.5" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Min Only</span>
          </div>
          <p className="text-xs font-bold text-white tabular-nums">
            {data.minimum_only.payoff_months} Mos
          </p>
          <p className="text-[10px] text-neutral-400">
            Interest: {formatCur(data.minimum_only.total_interest)}
          </p>
        </button>
      </div>

      {/* Trajectory Comparison Chart */}
      <div className="h-44 w-full pt-1">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data.comparison_timeline} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <XAxis
              dataKey="label"
              stroke="#52525B"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              interval={4}
            />
            <YAxis
              stroke="#52525B"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => (hideBalances ? '•' : `$${v}`)}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const pt = payload[0].payload;
                  return (
                    <div className="rounded-xl bg-[#121215] border border-white/15 p-2.5 shadow-2xl text-xs space-y-1">
                      <p className="text-neutral-400 text-[10px]">Month {pt.month}</p>
                      <p className="text-accent font-bold tabular-nums">
                        Avalanche: ${pt.avalanche_balance.toLocaleString()}
                      </p>
                      <p className="text-neutral-300 font-semibold tabular-nums">
                        Snowball: ${pt.snowball_balance.toLocaleString()}
                      </p>
                      <p className="text-rose-400 font-semibold tabular-nums">
                        Min Only: ${pt.minimum_only_balance.toLocaleString()}
                      </p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Line
              type="monotone"
              dataKey="avalanche_balance"
              name="Avalanche"
              stroke="#FF6A2B"
              strokeWidth={2.5}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="snowball_balance"
              name="Snowball"
              stroke="#3B82F6"
              strokeWidth={1.5}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="minimum_only_balance"
              name="Min Only"
              stroke="#EF4444"
              strokeDasharray="3 3"
              strokeWidth={1.5}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Explanation Drawer */}
      {showFormula && (
        <div className="mt-3 pt-3 border-t border-white/[0.08] text-xs text-neutral-300 space-y-2 bg-black/30 rounded-xl p-3">
          <p className="font-semibold text-accent flex items-center space-x-1">
            <Info className="w-3.5 h-3.5" />
            <span>Mathematical Comparison of Strategies:</span>
          </p>
          <ul className="text-[11px] text-neutral-400 space-y-1 list-disc list-inside">
            <li><span className="text-white">Debt Avalanche:</span> Excess ${extraPayment}/mo targets the highest APR loan first (e.g. 21.99% credit card). Mathematically guarantees lowest total interest.</li>
            <li><span className="text-white">Debt Snowball:</span> Excess ${extraPayment}/mo targets lowest balance loan first, optimizing for psychological momentum.</li>
            <li><span className="text-white">Rollover Snowballing:</span> As each debt is eliminated, its contractual payment is added to the active accelerator pool.</li>
          </ul>
        </div>
      )}
    </div>
  );
};
