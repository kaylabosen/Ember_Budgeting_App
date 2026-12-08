import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { HelpCircle, Info } from 'lucide-react';
import { CashFlowForecast } from '../../types';

interface CashFlowForecastCardProps {
  data: CashFlowForecast;
  hideBalances: boolean;
}

export const CashFlowForecastCard: React.FC<CashFlowForecastCardProps> = ({
  data,
  hideBalances,
}) => {
  const [showFormula, setShowFormula] = useState(false);

  // Sample points every 7 days for readable chart ticks
  const chartPoints = data.timeline.filter((_, idx) => idx % 4 === 0 || idx === data.timeline.length - 1);

  return (
    <div className="rounded-card bg-surface border border-hairline p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            90-Day Cash-Flow Forecast
          </span>
          <div className="flex items-center space-x-2 mt-0.5">
            <span className="text-xs text-neutral-300">Projected 90d balance:</span>
            <span className="text-sm font-bold text-white tabular-nums">
              {hideBalances ? '••••••' : `$${data.end_projected_balance.toFixed(2)}`}
            </span>
          </div>
        </div>

        <button
          onClick={() => setShowFormula(!showFormula)}
          className="flex items-center space-x-1 text-[11px] text-neutral-400 hover:text-white transition-colors"
        >
          <span>Math Model</span>
          <HelpCircle className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Fan Chart Spread Notice */}
      <div className="flex items-center justify-between text-[11px] text-neutral-400 px-1">
        <span>Confidence Fan: 10th - 90th percentile</span>
        <span>Daily Discretionary Burn: ${data.mean_daily_discretionary}/d (±${data.daily_volatility})</span>
      </div>

      {/* Recharts Area Chart with Shaded Confidence Band */}
      <div className="h-48 w-full pt-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartPoints} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="cashflowConfidenceBand" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#FF6A2B" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#FF6A2B" stopOpacity={0.03} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="label"
              stroke="#52525B"
              fontSize={10}
              tickLine={false}
              axisLine={false}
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
                      <p className="text-neutral-400 text-[10px]">{pt.label}</p>
                      <p className="font-bold text-accent tabular-nums">
                        Median: {hideBalances ? '••••' : `$${pt.median_balance.toFixed(2)}`}
                      </p>
                      <p className="text-[10px] text-neutral-400 tabular-nums">
                        Conservative (10%): ${pt.p10_conservative.toFixed(0)}
                      </p>
                      <p className="text-[10px] text-neutral-400 tabular-nums">
                        Optimistic (90%): ${pt.p90_optimistic.toFixed(0)}
                      </p>
                      {pt.net_scheduled !== 0 && (
                        <p className="text-[10px] text-emerald-400 pt-0.5 border-t border-white/5">
                          Net Scheduled Event: {pt.net_scheduled > 0 ? '+' : ''}${pt.net_scheduled.toFixed(2)}
                        </p>
                      )}
                    </div>
                  );
                }
                return null;
              }}
            />
            {/* Confidence Area */}
            <Area
              type="monotone"
              dataKey="p90_optimistic"
              stroke="none"
              fill="url(#cashflowConfidenceBand)"
            />
            <Area
              type="monotone"
              dataKey="p10_conservative"
              stroke="none"
              fill="#17171A"
            />
            {/* Median Line */}
            <Line
              type="monotone"
              dataKey="median_balance"
              stroke="#FF6A2B"
              strokeWidth={2.5}
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Mathematical Explanation Drawer */}
      {showFormula && (
        <div className="mt-3 pt-3 border-t border-white/[0.08] text-xs text-neutral-300 space-y-2 bg-black/30 rounded-xl p-3">
          <p className="font-semibold text-accent flex items-center space-x-1">
            <Info className="w-3.5 h-3.5" />
            <span>Quantitative Formulation (Brownian Random Walk):</span>
          </p>
          <p className="font-mono text-[11px] bg-black/40 p-2 rounded-lg border border-white/5 text-neutral-200">
            B_t = B_0 + ∑(Inflows - Outflows) - μ_daily * t ± 1.282 * σ_daily * √t
          </p>
          <ul className="text-[11px] text-neutral-400 space-y-1 list-disc list-inside">
            <li><span className="text-white">Deterministic Drift:</span> Applies confirmed payrolls and recurring bills on exact future dates.</li>
            <li><span className="text-white">Stochastic Variance:</span> Historical discretionary spending variance (σ = ${data.daily_volatility}) compounds with the square root of time (√t), producing mathematically sound confidence fan bands.</li>
          </ul>
        </div>
      )}
    </div>
  );
};
