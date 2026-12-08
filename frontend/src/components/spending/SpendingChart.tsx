import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { DailySpendPoint, WeeklySpendPoint } from '../../types';

interface SpendingChartProps {
  dailyChart: DailySpendPoint[];
  weeklyChart: WeeklySpendPoint[];
  momDiff: number;
  momPct: number;
  isSpendingHigher: boolean;
  hideBalances: boolean;
}

export const SpendingChart: React.FC<SpendingChartProps> = ({
  dailyChart,
  weeklyChart,
  momDiff,
  momPct,
  isSpendingHigher,
  hideBalances,
}) => {
  const [viewMode, setViewMode] = useState<'daily' | 'weekly'>('daily');

  const chartData = viewMode === 'daily' ? dailyChart : weeklyChart;
  const xKey = viewMode === 'daily' ? 'day' : 'label';

  return (
    <div className="rounded-card bg-surface border border-hairline p-4 space-y-3">
      {/* Chart Header */}
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Spending Pace
          </span>
          <div className="flex items-center space-x-1.5 mt-0.5">
            <span className="text-xs text-neutral-300">vs last month:</span>
            <span
              className={`text-xs font-bold flex items-center space-x-0.5 ${
                isSpendingHigher ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {isSpendingHigher ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
              <span>
                {isSpendingHigher ? '+' : ''}
                {momPct}% ({hideBalances ? '••••' : `${isSpendingHigher ? '+' : '-'}$${Math.abs(momDiff).toFixed(0)}`})
              </span>
            </span>
          </div>
        </div>

        {/* Daily / Weekly toggle */}
        <div className="flex items-center p-0.5 rounded-xl bg-white/[0.06] border border-white/[0.08]">
          <button
            onClick={() => setViewMode('daily')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              viewMode === 'daily'
                ? 'bg-accent text-white shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Daily
          </button>
          <button
            onClick={() => setViewMode('weekly')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              viewMode === 'weekly'
                ? 'bg-accent text-white shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Weekly
          </button>
        </div>
      </div>

      {/* Recharts Bar Chart */}
      <div className="h-44 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 5, right: 0, left: -25, bottom: 0 }}>
            <XAxis
              dataKey={xKey}
              stroke="#52525B"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              interval={viewMode === 'daily' ? 4 : 0}
            />
            <YAxis
              stroke="#52525B"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              tickFormatter={(val) => (hideBalances ? '•' : `$${val}`)}
            />
            <Tooltip
              cursor={{ fill: 'rgba(255, 106, 43, 0.08)' }}
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload;
                  return (
                    <div className="rounded-xl bg-[#121215] border border-white/15 p-2 shadow-xl text-xs">
                      <p className="text-neutral-400 text-[10px]">{data.day || data.label || data.date}</p>
                      <p className="font-bold text-accent tabular-nums">
                        {hideBalances ? '••••' : `$${Number(data.amount).toFixed(2)}`}
                      </p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
              {chartData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.amount > 200 ? '#FF6A2B' : 'rgba(255, 106, 43, 0.65)'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
