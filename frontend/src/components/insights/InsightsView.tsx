import React, { useState, useEffect } from 'react';
import {
  CashFlowForecast,
  MonteCarloResult,
  DebtPayoffComparison,
  FinancialHealthScore,
} from '../../types';
import {
  fetchCashFlowForecast,
  runMonteCarloSimulation,
  fetchDebtPayoff,
  fetchFinancialHealthScore,
} from '../../api/client';
import { CashFlowForecastCard } from './CashFlowForecastCard';
import { MonteCarloSimulatorCard } from './MonteCarloSimulatorCard';
import { DebtPayoffPlannerCard } from './DebtPayoffPlannerCard';
import { FinancialHealthScoreCard } from './FinancialHealthScoreCard';
import { TVMCalculatorCard } from './TVMCalculatorCard';
import { ExecutiveBriefingCard } from './ExecutiveBriefingCard';
import { WhatIfSimulatorCard } from './WhatIfSimulatorCard';
import { Sparkles, Activity, TrendingUp, Zap, Calculator, Sliders, Newspaper } from 'lucide-react';

interface InsightsViewProps {
  hideBalances: boolean;
  onNavigateToTab?: (tab: any) => void;
}

export const InsightsView: React.FC<InsightsViewProps> = ({ hideBalances, onNavigateToTab }) => {
  const [cashflow, setCashflow] = useState<CashFlowForecast | null>(null);
  const [monteCarlo, setMonteCarlo] = useState<MonteCarloResult | null>(null);
  const [debtPayoff, setDebtPayoff] = useState<{ strategies: DebtPayoffComparison; extra_payment: number } | null>(null);
  const [healthScore, setHealthScore] = useState<FinancialHealthScore | null>(null);
  const [insightsSummary, setInsightsSummary] = useState<any | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<'briefing' | 'what_if' | 'health' | 'cashflow' | 'monte_carlo' | 'debt' | 'tvm'>('briefing');
  const [isLoading, setIsLoading] = useState(true);

  const loadAllQuantitativeData = async () => {
    try {
      setIsLoading(true);
      const [cf, mc, dp, hs, ins] = await Promise.all([
        fetchCashFlowForecast(90),
        runMonteCarloSimulation({
          target_amount: 90000.0,
          current_amount: 28000.0,
          monthly_contribution: 1250.0,
          years: 4.0,
          expected_return: 0.075,
          volatility: 0.14,
          is_inflation_adjusted: true,
        }),
        fetchDebtPayoff(250.0),
        fetchFinancialHealthScore(),
        fetch('/api/insights/summary').then((r) => r.json()),
      ]);

      setCashflow(cf);
      setMonteCarlo(mc);
      setDebtPayoff(dp);
      setHealthScore(hs);
      setInsightsSummary(ins);
    } catch (err) {
      console.error('Error loading insights:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAllQuantitativeData();
  }, []);

  if (isLoading && (!cashflow || !healthScore || !insightsSummary)) {
    return (
      <div className="flex flex-col items-center justify-center p-16 space-y-3 text-neutral-400 text-xs">
        <div className="w-6 h-6 rounded-full border-2 border-accent border-t-transparent animate-spin" />
        <p className="font-medium">Synthesizing executive briefing & stochastic simulations...</p>
      </div>
    );
  }

  return (
    <div className="px-4 py-3 space-y-4 pb-8 animate-in fade-in duration-200">
      {/* Header */}
      <div>
        <div className="flex items-center space-x-1.5">
          <Sparkles className="w-4 h-4 text-accent" />
          <h2 className="text-base font-bold text-white tracking-tight">Quantitative Intelligence</h2>
        </div>
        <p className="text-xs text-neutral-400">Deterministic executive insights, What-If simulation & pure math</p>
      </div>

      {/* Subtab pill bar */}
      <div className="flex items-center space-x-1 overflow-x-auto pb-1 no-scrollbar text-xs">
        {[
          { id: 'briefing' as const, label: 'Executive Brief', icon: Newspaper },
          { id: 'what_if' as const, label: 'What-If Engine', icon: Sliders },
          { id: 'health' as const, label: 'Health Score', icon: Activity },
          { id: 'cashflow' as const, label: '90d Cashflow', icon: TrendingUp },
          { id: 'monte_carlo' as const, label: 'Monte Carlo', icon: Sparkles },
          { id: 'debt' as const, label: 'Debt Payoff', icon: Zap },
          { id: 'tvm' as const, label: 'TVM Growth', icon: Calculator },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl font-medium shrink-0 transition-all ${
                isActive
                  ? 'bg-white text-black font-bold shadow-sm'
                  : 'bg-surface border border-hairline text-neutral-400 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab View */}
      {activeSubTab === 'briefing' && insightsSummary && (
        <ExecutiveBriefingCard
          briefing={insightsSummary.weekly_briefing}
          actions={insightsSummary.next_best_actions}
          onActionClick={(targetTab) => {
            if (targetTab === 'insights') {
              setActiveSubTab('debt');
            } else if (onNavigateToTab) {
              onNavigateToTab(targetTab);
            }
          }}
        />
      )}

      {activeSubTab === 'what_if' && (
        <WhatIfSimulatorCard hideBalances={hideBalances} />
      )}

      {activeSubTab === 'health' && healthScore && (
        <FinancialHealthScoreCard data={healthScore} />
      )}

      {activeSubTab === 'cashflow' && cashflow && (
        <CashFlowForecastCard data={cashflow} hideBalances={hideBalances} />
      )}

      {activeSubTab === 'monte_carlo' && monteCarlo && (
        <MonteCarloSimulatorCard initialData={monteCarlo} hideBalances={hideBalances} />
      )}

      {activeSubTab === 'debt' && debtPayoff && (
        <DebtPayoffPlannerCard
          data={debtPayoff.strategies}
          extraPayment={debtPayoff.extra_payment}
          hideBalances={hideBalances}
        />
      )}

      {activeSubTab === 'tvm' && (
        <TVMCalculatorCard hideBalances={hideBalances} />
      )}
    </div>
  );
};
