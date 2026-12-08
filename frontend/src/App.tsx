import React, { useState, useEffect } from 'react';
import { MobileFrame } from './components/layout/MobileFrame';
import { TopBar } from './components/layout/TopBar';
import { BottomNav } from './components/layout/BottomNav';
import { HomeView } from './components/home/HomeView';
import { SpendingView } from './components/spending/SpendingView';
import { BudgetsView } from './components/budgets/BudgetsView';
import { BillsView } from './components/bills/BillsView';
import { PortfolioView } from './components/portfolio/PortfolioView';
import { InsightsView } from './components/insights/InsightsView';
import { TabType, DashboardSummary } from './types';
import { fetchDashboard, reseedDatabase, resetAllData } from './api/client';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const t = params.get('tab') as TabType;
      if (['home', 'spending', 'budgets', 'bills', 'portfolio', 'insights'].includes(t)) {
        return t;
      }
    }
    return 'home';
  });
  const [hideBalances, setHideBalances] = useState(false);
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await fetchDashboard();
      setDashboard(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to connect to Ember backend.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleReseed = async () => {
    try {
      setIsLoading(true);
      await reseedDatabase();
      await loadData();
    } catch (err: any) {
      alert('Error reseeding: ' + err.message);
    }
  };

  const handleReset = async () => {
    try {
      setIsLoading(true);
      await resetAllData();
      await loadData();
    } catch (err: any) {
      alert('Error resetting data: ' + err.message);
    }
  };

  return (
    <MobileFrame>
      <TopBar
        hideBalances={hideBalances}
        onToggleHideBalances={() => setHideBalances(!hideBalances)}
        isSampleData={dashboard?.is_sample_data ?? true}
        onReseed={handleReseed}
        onReset={handleReset}
      />

      <main className="flex-1">
        {isLoading && !dashboard && (
          <div className="flex flex-col items-center justify-center p-16 space-y-3 text-neutral-400 text-xs">
            <div className="w-6 h-6 rounded-full border-2 border-accent border-t-transparent animate-spin" />
            <p className="font-medium">Connecting to financial calculation engine...</p>
          </div>
        )}

        {error && (
          <div className="m-4 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs space-y-2">
            <p className="font-semibold">Backend Connection Warning</p>
            <p className="text-[11px] text-neutral-400">{error}</p>
            <button
              onClick={loadData}
              className="px-3 py-1.5 rounded-lg bg-rose-500 text-white font-semibold text-xs hover:bg-rose-600 transition-colors"
            >
              Retry Connection
            </button>
          </div>
        )}

        {dashboard && activeTab === 'home' && (
          <HomeView
            data={dashboard}
            hideBalances={hideBalances}
            onNavigateToTab={(t) => setActiveTab(t)}
          />
        )}

        {dashboard && activeTab === 'spending' && (
          <SpendingView hideBalances={hideBalances} accounts={dashboard.accounts} />
        )}

        {activeTab === 'budgets' && (
          <BudgetsView hideBalances={hideBalances} />
        )}

        {activeTab === 'bills' && (
          <BillsView hideBalances={hideBalances} />
        )}

        {activeTab === 'portfolio' && (
          <PortfolioView hideBalances={hideBalances} />
        )}

        {activeTab === 'insights' && (
          <InsightsView
            hideBalances={hideBalances}
            onNavigateToTab={(t) => setActiveTab(t)}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onChangeTab={(tab) => setActiveTab(tab)}
      />
    </MobileFrame>
  );
};

export default App;
