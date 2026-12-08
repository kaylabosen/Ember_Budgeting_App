import React, { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { HelpCircle, Info } from 'lucide-react';
import { TVMGrowthResult } from '../../types';
import { fetchTVMGrowth } from '../../api/client';

interface TVMCalculatorCardProps {
  hideBalances: boolean;
}

export const TVMCalculatorCard: React.FC<TVMCalculatorCardProps> = ({
  hideBalances,
}) => {
  const [data, setData] = useState<TVMGrowthResult | null>(null);
  const [pv, setPv] = useState(10000);
  const [pmt, setPmt] = useState(500);
  const [rate, setRate] = useState(0.07);
  const [years, setYears] = useState(10);
  const [showFormula, setShowFormula] = useState(false);

  const calculate = async () => {
    try {
      const res = await fetchTVMGrowth({
        present_value: pv,
        monthly_payment: pmt,
        annual_rate: rate,
        years: years,
      });
      setData(res);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    calculate();
  }, [pv, pmt, rate, years]);

  return (
    <div className="rounded-card bg-surface border border-hairline p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Time Value of Money (TVM)
          </span>
          <div className="flex items-center space-x-2 mt-0.5">
            <span className="text-xs text-neutral-300">Compound FV ({years}y):</span>
            <span className="text-sm font-bold text-accent tabular-nums">
              {hideBalances ? '••••••' : `$${data?.comparison.final_balance.toLocaleString()}`}
            </span>
          </div>
        </div>

        <button
          onClick={() => setShowFormula(!showFormula)}
          className="flex items-center space-x-1 text-[11px] text-neutral-400 hover:text-white transition-colors"
        >
          <span>Formula</span>
          <HelpCircle className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Metrics Row */}
      {data && (
        <div className="grid grid-cols-3 gap-2">
          <div className="p-2.5 rounded-xl bg-black/20 border border-white/[0.04]">
            <span className="text-[10px] text-neutral-400 block mb-0.5">Deposits</span>
            <span className="text-xs font-bold text-white tabular-nums">
              {hideBalances ? '••••' : `$${data.comparison.total_contributed.toLocaleString()}`}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-black/20 border border-white/[0.04]">
            <span className="text-[10px] text-neutral-400 block mb-0.5">Interest Earned</span>
            <span className="text-xs font-bold text-emerald-400 tabular-nums">
              {hideBalances ? '••••' : `+$${data.comparison.total_interest_earned.toLocaleString()}`}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-black/20 border border-white/[0.04]">
            <span className="text-[10px] text-neutral-400 block mb-0.5">Wealth Multiplier</span>
            <span className="text-xs font-bold text-accent tabular-nums">
              {data.comparison.multiplier}x
            </span>
          </div>
        </div>
      )}

      {/* Trajectory comparison chart */}
      {data && (
        <div className="h-44 w-full pt-1">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.comparison.timeline} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <XAxis
                dataKey="year"
                stroke="#52525B"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                tickFormatter={(y) => `Yr ${y}`}
              />
              <YAxis
                stroke="#52525B"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => (hideBalances ? '•' : `$${(v / 1000).toFixed(0)}k`)}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const pt = payload[0].payload;
                    return (
                      <div className="rounded-xl bg-[#121215] border border-white/15 p-2.5 shadow-2xl text-xs space-y-1">
                        <p className="text-neutral-400 text-[10px]">Year {pt.year}</p>
                        <p className="text-accent font-bold tabular-nums">
                          Total Wealth: ${pt.total_balance.toLocaleString()}
                        </p>
                        <p className="text-neutral-300 tabular-nums">
                          Contributions: ${pt.total_contributed.toLocaleString()}
                        </p>
                        <p className="text-emerald-400 tabular-nums">
                          Interest: +${pt.interest_earned.toLocaleString()}
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Line
                type="monotone"
                dataKey="total_balance"
                stroke="#FF6A2B"
                strokeWidth={2.5}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="total_contributed"
                stroke="#71717A"
                strokeDasharray="3 3"
                strokeWidth={1.5}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Sliders */}
      <div className="p-3 rounded-2xl bg-black/40 border border-white/5 space-y-2.5 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-neutral-400">Initial Principal:</span>
          <span className="font-bold text-white tabular-nums">${pv.toLocaleString()}</span>
        </div>
        <input
          type="range"
          min="0"
          max="50000"
          step="1000"
          value={pv}
          onChange={(e) => setPv(Number(e.target.value))}
          className="w-full accent-accent"
        />

        <div className="flex items-center justify-between">
          <span className="text-neutral-400">Monthly Deposit:</span>
          <span className="font-bold text-white tabular-nums">${pmt}/mo</span>
        </div>
        <input
          type="range"
          min="100"
          max="2500"
          step="50"
          value={pmt}
          onChange={(e) => setPmt(Number(e.target.value))}
          className="w-full accent-accent"
        />

        <div className="grid grid-cols-2 gap-2">
          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-neutral-400">Years:</span>
              <span className="font-bold text-white">{years}y</span>
            </div>
            <input
              type="range"
              min="2"
              max="30"
              step="1"
              value={years}
              onChange={(e) => setYears(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-neutral-400">Return:</span>
              <span className="font-bold text-white">{(rate * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              min="0.02"
              max="0.12"
              step="0.005"
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
        </div>
      </div>

      {showFormula && (
        <div className="mt-3 pt-3 border-t border-white/[0.08] text-xs text-neutral-300 space-y-2 bg-black/30 rounded-xl p-3">
          <p className="font-semibold text-accent flex items-center space-x-1">
            <Info className="w-3.5 h-3.5" />
            <span>Future Value of Ordinary Annuity Formula:</span>
          </p>
          <p className="font-mono text-[11px] bg-black/40 p-2 rounded-lg border border-white/5 text-neutral-200">
            FV = PV * (1 + r)^n + PMT * [((1 + r)^n - 1) / r]
          </p>
          <p className="text-[11px] text-neutral-400">
            Reference: Brealey & Myers, Principles of Corporate Finance. Demonstrates how compound interest accelerates wealth exponentially over linear deposits.
          </p>
        </div>
      )}
    </div>
  );
};
