import React, { useState, useEffect } from 'react';
import { Sliders, Sparkles, TrendingUp, BookOpen, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface WhatIfSimulatorCardProps {
  hideBalances: boolean;
}

export const WhatIfSimulatorCard: React.FC<WhatIfSimulatorCardProps> = ({ hideBalances }) => {
  const [diningCut, setDiningCut] = useState(100);
  const [entertainmentCut, setEntertainmentCut] = useState(50);
  const [subscriptionCut, setSubscriptionCut] = useState(25);
  const [showMath, setShowMath] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);

  const [result, setResult] = useState<{
    monthly_savings_boost: number;
    annual_cash_saved: number;
    one_year_invested_future_value: number;
    five_year_invested_future_value: number;
    baseline_goal_probability: number;
    simulated_goal_probability: number;
    goal_probability_increase_pct: number;
    terminal_wealth_gain: number;
    plain_english_impact: string;
  } | null>(null);

  const runSimulation = async () => {
    try {
      setIsSimulating(true);
      const res = await fetch('/api/insights/what-if', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category_cuts: {
            'Dining & Food': diningCut,
            'Entertainment': entertainmentCut,
          },
          canceled_subscriptions_total: subscriptionCut,
          goal_target: 35000.0,
          goal_horizon_months: 36,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setResult(data);
      }
    } catch (e) {
      console.error('What-If simulation failed:', e);
    } finally {
      setIsSimulating(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      runSimulation();
    }, 200);
    return () => clearTimeout(timer);
  }, [diningCut, entertainmentCut, subscriptionCut]);

  const totalMonthlyTrim = diningCut + entertainmentCut + subscriptionCut;

  return (
    <div className="rounded-3xl bg-[#17171A] border border-white/[0.08] p-5 shadow-2xl relative overflow-hidden space-y-5">
      {/* Glow */}
      <div className="absolute top-0 right-0 w-44 h-44 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex items-start justify-between relative z-10">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-1.5 rounded-xl bg-orange-500/20 border border-orange-500/30 text-accent">
              <Sliders className="w-4 h-4" />
            </span>
            <h3 className="text-base font-bold text-white tracking-tight">"What-If" Scenario Engine</h3>
            {isSimulating && (
              <span className="text-[10px] text-accent animate-pulse">Calculating...</span>
            )}
          </div>
          <p className="text-[11px] text-neutral-400 mt-0.5">
            Test budget trims &amp; subscription cancellations (${totalMonthlyTrim}/mo total)
          </p>
        </div>

        <button
          onClick={() => setShowMath(!showMath)}
          className="flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs text-neutral-300 transition-colors"
        >
          <BookOpen className="w-3.5 h-3.5 text-accent" />
          <span>Formula</span>
          {showMath ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Math Drawer */}
      <AnimatePresence>
        {showMath && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden rounded-2xl bg-[#0B0B0D] border border-white/[0.06] p-4 text-xs space-y-2 text-neutral-300"
          >
            <p className="font-semibold text-white">Scenario Projection Model:</p>
            <p className="font-mono text-[11px] text-neutral-400">
              FV_5yr = PMT * [((1 + r)^n - 1) / r]
            </p>
            <p className="text-[11px] text-neutral-400">
              Where PMT = total monthly cuts freed up, r = 7% / 12, n = 60 months. 
              The incremental capital is dynamically fed into a 2,000-run Monte Carlo simulation to quantify the increase in goal hit probability.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sliders */}
      <div className="space-y-4 rounded-2xl bg-[#0B0B0D] border border-white/[0.06] p-4">
        {/* Slider 1: Dining */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="font-medium text-neutral-300">Trim Dining &amp; Takeout</span>
            <span className="font-bold text-accent font-mono">-${diningCut}/mo</span>
          </div>
          <input
            type="range"
            min="0"
            max="300"
            step="25"
            value={diningCut}
            onChange={(e) => setDiningCut(Number(e.target.value))}
            className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-accent"
          />
          <div className="flex justify-between text-[10px] text-neutral-400">
            <span>$0</span>
            <span>$150</span>
            <span>$300</span>
          </div>
        </div>

        {/* Slider 2: Entertainment */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="font-medium text-neutral-300">Trim Entertainment &amp; Leisure</span>
            <span className="font-bold text-accent font-mono">-${entertainmentCut}/mo</span>
          </div>
          <input
            type="range"
            min="0"
            max="150"
            step="10"
            value={entertainmentCut}
            onChange={(e) => setEntertainmentCut(Number(e.target.value))}
            className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-accent"
          />
          <div className="flex justify-between text-[10px] text-neutral-400">
            <span>$0</span>
            <span>$75</span>
            <span>$150</span>
          </div>
        </div>

        {/* Slider 3: Subscriptions */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="font-medium text-neutral-300">Cancel Unused Subscriptions</span>
            <span className="font-bold text-accent font-mono">-${subscriptionCut}/mo</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={subscriptionCut}
            onChange={(e) => setSubscriptionCut(Number(e.target.value))}
            className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-accent"
          />
          <div className="flex justify-between text-[10px] text-neutral-400">
            <span>$0</span>
            <span>$50</span>
            <span>$100</span>
          </div>
        </div>
      </div>

      {/* Live Impact Card */}
      {result && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            {/* 12-Mo Accumulation */}
            <div className="rounded-2xl bg-white/[0.03] border border-white/[0.06] p-3.5 flex flex-col justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                12-Month Cash Saved
              </span>
              <div className="mt-1">
                <span className="text-lg font-extrabold text-white font-mono">
                  {hideBalances ? '••••••' : `+$${result.annual_cash_saved.toLocaleString()}`}
                </span>
                <span className="block text-[10px] text-neutral-400 mt-0.5">
                  +${result.monthly_savings_boost}/mo freed
                </span>
              </div>
            </div>

            {/* 5-Yr Invested FV */}
            <div className="rounded-2xl bg-gradient-to-br from-accent/10 to-orange-500/5 border border-accent/20 p-3.5 flex flex-col justify-between">
              <div className="flex items-center space-x-1 text-[10px] font-bold uppercase tracking-wider text-accent">
                <TrendingUp className="w-3 h-3" />
                <span>5-Yr Invested (7%)</span>
              </div>
              <div className="mt-1">
                <span className="text-lg font-extrabold text-white font-mono">
                  {hideBalances ? '••••••' : `+$${result.five_year_invested_future_value.toLocaleString()}`}
                </span>
                <span className="block text-[10px] text-emerald-400 mt-0.5">
                  Compound index growth
                </span>
              </div>
            </div>
          </div>

          {/* Plain English Impact Box */}
          <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-3.5 text-xs text-neutral-200 leading-relaxed">
            <div className="flex items-center space-x-1.5 text-emerald-400 font-bold mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Quantitative Impact Insight</span>
            </div>
            <p className="text-[11px] text-neutral-300">
              {result.plain_english_impact}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
