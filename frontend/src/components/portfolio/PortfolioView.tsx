import React, { useState, useEffect } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  TrendingUp,
  Layers,
  Newspaper,
  Compass,
} from 'lucide-react';
import { PortfolioSummary } from '../../types';
import { fetchPortfolio } from '../../api/client';

interface PortfolioViewProps {
  hideBalances: boolean;
}

export const PortfolioView: React.FC<PortfolioViewProps> = ({ hideBalances }) => {
  const [data, setData] = useState<PortfolioSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadPortfolio = async () => {
    try {
      setIsLoading(true);
      const res = await fetchPortfolio();
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPortfolio();
  }, []);

  if (isLoading && !data) {
    return (
      <div className="flex flex-col items-center justify-center p-16 space-y-3 text-neutral-400 text-xs">
        <div className="w-6 h-6 rounded-full border-2 border-accent border-t-transparent animate-spin" />
        <p className="font-medium">Connecting to Finnhub & FRED macroeconomic series...</p>
      </div>
    );
  }

  if (!data) return null;

  const formatCur = (val: number) =>
    hideBalances
      ? '••••••'
      : `$${Math.round(val).toLocaleString()}`;

  return (
    <div className="px-4 py-3 space-y-4 pb-8 animate-in fade-in duration-200">
      {/* Net Worth Hero Card */}
      <div className="rounded-[26px] bg-gradient-to-br from-[#1A1A20] via-[#141418] to-[#0E0E12] border border-white/10 p-5 shadow-2xl relative overflow-hidden space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Total Net Worth
            </span>
            {data.is_sample_data && (
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                Sample Market Quotes
              </span>
            )}
          </div>
          <div className="flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-bold border border-emerald-500/25">
            <TrendingUp className="w-3 h-3" />
            <span>+{data.unrealized_gain_pct}% All-Time</span>
          </div>
        </div>

        <div>
          <h1 className="text-3xl font-extrabold text-white tabular-nums tracking-tight">
            {hideBalances ? '••••••••' : `$${data.net_worth.toLocaleString()}`}
          </h1>
          <p className="text-xs text-neutral-400 mt-0.5">
            Cash: {formatCur(data.total_cash)} • Investments: {formatCur(data.total_investments)} • Debt: -{formatCur(data.total_debt)}
          </p>
        </div>

        {/* Net Worth 6-Month Trend Chart */}
        <div className="h-32 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.net_worth_trend} margin={{ top: 5, right: 0, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id="netWorthGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="month"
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
                      <div className="rounded-xl bg-[#121215] border border-white/15 p-2 shadow-xl text-xs">
                        <p className="text-neutral-400 text-[10px]">{pt.month}</p>
                        <p className="font-bold text-emerald-400 tabular-nums">
                          Net Worth: ${pt.net_worth.toLocaleString()}
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Area
                type="monotone"
                dataKey="net_worth"
                stroke="#10B981"
                strokeWidth={2}
                fill="url(#netWorthGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Opportunity Cost Insight Card (FRED Anchored) */}
      <div className="rounded-2xl bg-gradient-to-br from-amber-500/[0.08] via-surface to-surface border border-amber-500/25 p-4 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-amber-400 font-bold text-xs">
            <Compass className="w-4 h-4" />
            <span>Opportunity Cost Intelligence (FRED Data)</span>
          </div>
          <span className="text-[10px] text-neutral-400 font-mono">
            10Y Treasury: {data.macro_benchmarks.treasury_10y_yield_pct}%
          </span>
        </div>

        <p className="text-xs text-neutral-300 leading-relaxed">
          {data.opportunity_cost.plain_english_insight}
        </p>

        <div className="pt-2 border-t border-white/5 flex items-center justify-between text-xs">
          <span className="text-neutral-400">Potential Lost Annual Yield:</span>
          <span className="font-bold text-amber-400 tabular-nums">
            {hideBalances ? '••••' : `+$${data.opportunity_cost.lost_interest_annual.toFixed(2)} / year`}
          </span>
        </div>
      </div>

      {/* Risk Profile & Weighted Beta Gauge */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-surface border border-hairline p-3.5 space-y-1">
          <span className="text-[10px] text-neutral-400 uppercase tracking-wider font-semibold block">
            Weighted Beta (β)
          </span>
          <p className="text-xl font-extrabold text-white tabular-nums">
            {data.weighted_beta}
          </p>
          <p className="text-[10px] text-accent font-medium">
            {data.portfolio_risk_profile}
          </p>
        </div>

        <div className="rounded-2xl bg-surface border border-hairline p-3.5 space-y-1">
          <span className="text-[10px] text-neutral-400 uppercase tracking-wider font-semibold block">
            Macro Environment
          </span>
          <p className="text-xl font-extrabold text-white tabular-nums">
            {data.macro_benchmarks.cpi_inflation_pct}%
          </p>
          <p className="text-[10px] text-neutral-400">
            FRED CPI • Fed Funds: {data.macro_benchmarks.fed_funds_rate_pct}%
          </p>
        </div>
      </div>

      {/* Asset Allocation Breakdown */}
      <div className="space-y-2.5">
        <div className="flex items-center space-x-2">
          <Layers className="w-4 h-4 text-accent" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
            Asset Class Allocation
          </h3>
        </div>

        <div className="rounded-2xl bg-surface border border-hairline p-4 space-y-3">
          {/* Multi-segment colored progress bar */}
          <div className="w-full h-2.5 rounded-full bg-white/[0.06] overflow-hidden flex">
            {data.asset_allocation.map((item, idx) => {
              const colors = ['#FF6A2B', '#10B981', '#3B82F6', '#8B5CF6', '#F59E0B'];
              return (
                <div
                  key={item.asset_class}
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${item.percentage}%`,
                    backgroundColor: colors[idx % colors.length],
                  }}
                  title={`${item.asset_class}: ${item.percentage}%`}
                />
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-1">
            {data.asset_allocation.map((item, idx) => {
              const colors = ['#FF6A2B', '#10B981', '#3B82F6', '#8B5CF6', '#F59E0B'];
              return (
                <div key={item.asset_class} className="flex items-center justify-between p-1.5 rounded-lg bg-black/20">
                  <div className="flex items-center space-x-1.5">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: colors[idx % colors.length] }}
                    />
                    <span className="text-neutral-300">{item.asset_class}</span>
                  </div>
                  <span className="font-semibold text-white tabular-nums">
                    {item.percentage}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Holdings & Watchlist */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
          Holdings & Live Market Quotes
        </h3>

        <div className="space-y-2">
          {data.holdings.map((h) => {
            const isGain = h.daily_change >= 0;
            return (
              <div
                key={h.id}
                className="flex items-center justify-between rounded-2xl bg-surface border border-hairline p-3.5 hover:border-white/15 transition-all"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-center font-bold text-xs text-white">
                    {h.symbol}
                  </div>
                  <div>
                    <div className="flex items-center space-x-1.5">
                      <span className="text-xs font-bold text-white tracking-tight">
                        {h.name}
                      </span>
                      <span className="text-[10px] text-neutral-400 font-mono">
                        β {h.beta}
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      {h.shares} shs @ ${h.avg_cost.toFixed(2)} • {h.asset_class}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-xs font-bold text-white tabular-nums">
                    {hideBalances ? '••••' : `$${h.current_price.toFixed(2)}`}
                  </p>
                  <p className={`text-[10px] font-semibold tabular-nums ${isGain ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {isGain ? '+' : ''}{h.daily_change_pct}% ({hideBalances ? '••' : `${isGain ? '+' : ''}$${h.daily_change.toFixed(2)}`})
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Finnhub Live Market News */}
      <div className="space-y-2.5 pt-2">
        <div className="flex items-center space-x-2">
          <Newspaper className="w-4 h-4 text-accent" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
            Market News (Finnhub Live Feed)
          </h3>
        </div>

        <div className="space-y-2">
          {data.market_news.map((item) => (
            <div
              key={item.id}
              className="p-3 rounded-2xl bg-surface border border-hairline space-y-1 hover:border-white/15 transition-all text-xs"
            >
              <div className="flex items-center justify-between text-[10px] text-neutral-400">
                <span className="font-semibold text-accent">{item.source}</span>
                <span>Live Feed</span>
              </div>
              <p className="text-xs font-semibold text-white leading-snug">
                {item.headline}
              </p>
              {item.summary && (
                <p className="text-[11px] text-neutral-400 line-clamp-2">
                  {item.summary}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
