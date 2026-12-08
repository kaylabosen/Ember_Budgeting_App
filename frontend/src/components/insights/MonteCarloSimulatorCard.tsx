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
import { HelpCircle, Info, RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';
import { MonteCarloResult } from '../../types';
import { runMonteCarloSimulation } from '../../api/client';

interface MonteCarloSimulatorCardProps {
  initialData: MonteCarloResult;
  hideBalances: boolean;
}

export const MonteCarloSimulatorCard: React.FC<MonteCarloSimulatorCardProps> = ({
  initialData,
  hideBalances,
}) => {
  const [data, setData] = useState<MonteCarloResult>(initialData);
  const [target, setTarget] = useState(initialData.target_amount);
  const [monthly, setMonthly] = useState(initialData.monthly_contribution);
  const [years, setYears] = useState(initialData.years);
  const [expectedReturn, setExpectedReturn] = useState(0.07);
  const [volatility, setVolatility] = useState(0.15);
  const [isInflationAdjusted, setIsInflationAdjusted] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);
  const [showFormula, setShowFormula] = useState(false);

  const handleSimulate = async () => {
    setIsSimulating(true);
    try {
      const res = await runMonteCarloSimulation({
        target_amount: target,
        current_amount: data.current_amount,
        monthly_contribution: monthly,
        years: years,
        expected_return: expectedReturn,
        volatility: volatility,
        is_inflation_adjusted: isInflationAdjusted,
      });
      setData(res);
    } catch (err: any) {
      alert(err.message || 'Simulation failed');
    } finally {
      setIsSimulating(false);
    }
  };

  return (
    <div className="rounded-card bg-surface border border-hairline p-4 space-y-3">
      {/* Card Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Monte Carlo Goal Simulator
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-accent/15 text-accent border border-accent/25">
              5,000 Runs
            </span>
          </div>

          <div className="flex items-center space-x-2 mt-0.5">
            <span className="text-xs text-neutral-300">Target Success Probability:</span>
            <span className={`text-sm font-bold flex items-center space-x-1 ${
              data.is_on_track ? 'text-emerald-400' : 'text-amber-400'
            }`}>
              {data.is_on_track ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
              <span>{data.success_probability_pct}%</span>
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

      {/* Fan Chart Spread */}
      <div className="h-44 w-full pt-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data.fan_chart} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="monteCarloSpread" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10B981" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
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
              tickFormatter={(v) => (hideBalances ? '•' : `$${(v / 1000).toFixed(0)}k`)}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const pt = payload[0].payload;
                  return (
                    <div className="rounded-xl bg-[#121215] border border-white/15 p-2.5 shadow-2xl text-xs space-y-1">
                      <p className="text-neutral-400 text-[10px]">{pt.label}</p>
                      <p className="font-bold text-emerald-400 tabular-nums">
                        Median (50%): {hideBalances ? '••••' : `$${pt.p50_median.toLocaleString()}`}
                      </p>
                      <p className="text-[10px] text-neutral-400 tabular-nums">
                        Conservative (10%): ${pt.p10_conservative.toLocaleString()}
                      </p>
                      <p className="text-[10px] text-neutral-400 tabular-nums">
                        Optimistic (90%): ${pt.p90_optimistic.toLocaleString()}
                      </p>
                      <p className="text-[10px] text-accent font-semibold pt-1 border-t border-white/5">
                        Target: ${pt.target.toLocaleString()}
                      </p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Area
              type="monotone"
              dataKey="p90_optimistic"
              stroke="none"
              fill="url(#monteCarloSpread)"
            />
            <Area
              type="monotone"
              dataKey="p10_conservative"
              stroke="none"
              fill="#17171A"
            />
            <Line
              type="monotone"
              dataKey="p50_median"
              stroke="#10B981"
              strokeWidth={2.5}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="target"
              stroke="#EF4444"
              strokeDasharray="4 4"
              strokeWidth={1.5}
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Interactive Controls Grid */}
      <div className="p-3 rounded-2xl bg-black/40 border border-white/5 space-y-3 text-xs">
        {/* Sliders */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-neutral-400">Target Goal ($):</span>
            <span className="font-bold text-white tabular-nums">${target.toLocaleString()}</span>
          </div>
          <input
            type="range"
            min="20000"
            max="300000"
            step="5000"
            value={target}
            onChange={(e) => setTarget(Number(e.target.value))}
            className="w-full accent-accent"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-neutral-400">Monthly Contribution:</span>
            <span className="font-bold text-white tabular-nums">${monthly}/mo</span>
          </div>
          <input
            type="range"
            min="100"
            max="3000"
            step="50"
            value={monthly}
            onChange={(e) => setMonthly(Number(e.target.value))}
            className="w-full accent-accent"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-neutral-400">Exp Return:</span>
              <span className="font-bold text-white">{(expectedReturn * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              min="0.04"
              max="0.12"
              step="0.01"
              value={expectedReturn}
              onChange={(e) => setExpectedReturn(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-neutral-400">Volatility:</span>
              <span className="font-bold text-white">{(volatility * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              min="0.05"
              max="0.25"
              step="0.01"
              value={volatility}
              onChange={(e) => setVolatility(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-neutral-400">Time Horizon:</span>
            <span className="font-bold text-white tabular-nums">{years} Years</span>
          </div>
          <input
            type="range"
            min="1"
            max="15"
            step="0.5"
            value={years}
            onChange={(e) => setYears(Number(e.target.value))}
            className="w-full accent-accent"
          />
        </div>

        {/* Inflation Adjustment Toggle & Re-run */}
        <div className="flex items-center justify-between pt-1 border-t border-white/5">
          <label className="flex items-center space-x-2 text-[11px] text-neutral-300 cursor-pointer">
            <input
              type="checkbox"
              checked={isInflationAdjusted}
              onChange={(e) => setIsInflationAdjusted(e.target.checked)}
              className="rounded text-accent focus:ring-accent bg-surface border-white/20 w-3.5 h-3.5"
            />
            <span>Inflation-Adjusted (Real Returns via FRED CPI)</span>
          </label>

          <button
            onClick={handleSimulate}
            disabled={isSimulating}
            className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-white text-black font-bold text-xs hover:bg-neutral-200 transition-all shadow-md shadow-white/10"
          >
            <RefreshCw className={`w-3 h-3 ${isSimulating ? 'animate-spin' : ''}`} />
            <span>Simulate</span>
          </button>
        </div>
      </div>

      {/* Explanation Drawer */}
      {showFormula && (
        <div className="mt-3 pt-3 border-t border-white/[0.08] text-xs text-neutral-300 space-y-2 bg-black/30 rounded-xl p-3">
          <p className="font-semibold text-accent flex items-center space-x-1">
            <Info className="w-3.5 h-3.5" />
            <span>Mathematical Model (Geometric Brownian Motion):</span>
          </p>
          <p className="font-mono text-[11px] bg-black/40 p-2 rounded-lg border border-white/5 text-neutral-200">
            S_(t+1) = (S_t + C) * exp[(μ - 0.5*σ²)*Δt + σ*√Δt * Z]
          </p>
          <p className="text-[11px] text-neutral-400">
            Ember simulates 5,000 randomized market return sequences. Unlike deterministic compound calculators that assume a constant straight 7% return every year, Monte Carlo accounts for the sequence-of-returns risk and market drawdowns.
          </p>
        </div>
      )}
    </div>
  );
};
