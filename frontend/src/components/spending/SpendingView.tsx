import React, { useState, useEffect } from 'react';
import { SpendingAnalytics, Transaction, Account } from '../../types';
import { fetchSpendingAnalytics, fetchTransactions } from '../../api/client';
import { SpendingChart } from './SpendingChart';
import { CategoryBreakdown } from './CategoryBreakdown';
import { MerchantDrilldown } from './MerchantDrilldown';
import { TransactionList } from './TransactionList';
import { CSVImportModal } from './CSVImportModal';
import { PieChart, ListFilter, Store, Upload } from 'lucide-react';

interface SpendingViewProps {
  hideBalances: boolean;
  accounts?: Account[];
}

export const SpendingView: React.FC<SpendingViewProps> = ({ hideBalances, accounts = [] }) => {
  const [subTab, setSubTab] = useState<'analytics' | 'transactions' | 'merchants'>('analytics');
  const [analytics, setAnalytics] = useState<SpendingAnalytics | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showImportModal, setShowImportModal] = useState(false);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [anData, txData] = await Promise.all([
        fetchSpendingAnalytics(),
        fetchTransactions({ limit: 100 }),
      ]);
      setAnalytics(anData);
      setTransactions(txData.items);
      setCategories(txData.categories);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (isLoading && !analytics) {
    return (
      <div className="flex items-center justify-center p-12 text-neutral-400 text-xs">
        <div className="w-5 h-5 rounded-full border-2 border-accent border-t-transparent animate-spin mr-2" />
        <span>Loading spending intelligence...</span>
      </div>
    );
  }

  return (
    <div className="px-4 py-3 space-y-4 pb-8 animate-in fade-in duration-200">
      {/* Sub-tab Navigation */}
      <div className="flex items-center p-1 rounded-2xl bg-[#17171A] border border-hairline">
        <button
          onClick={() => setSubTab('analytics')}
          className={`flex-1 flex items-center justify-center space-x-1.5 py-2 rounded-xl text-xs font-semibold transition-all ${
            subTab === 'analytics'
              ? 'bg-white text-black shadow-sm'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <PieChart className="w-3.5 h-3.5" />
          <span>Analytics</span>
        </button>

        <button
          onClick={() => setSubTab('transactions')}
          className={`flex-1 flex items-center justify-center space-x-1.5 py-2 rounded-xl text-xs font-semibold transition-all ${
            subTab === 'transactions'
              ? 'bg-white text-black shadow-sm'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <ListFilter className="w-3.5 h-3.5" />
          <span>Transactions</span>
        </button>

        <button
          onClick={() => setSubTab('merchants')}
          className={`flex-1 flex items-center justify-center space-x-1.5 py-2 rounded-xl text-xs font-semibold transition-all ${
            subTab === 'merchants'
              ? 'bg-white text-black shadow-sm'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <Store className="w-3.5 h-3.5" />
          <span>Merchants</span>
        </button>

        <button
          onClick={() => setShowImportModal(true)}
          className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-white/[0.04] transition-colors"
          title="Import CSV"
        >
          <Upload className="w-3.5 h-3.5 text-accent" />
        </button>
      </div>

      {showImportModal && (
        <CSVImportModal
          accounts={accounts}
          onClose={() => setShowImportModal(false)}
          onSuccess={loadData}
        />
      )}

      {/* Sub-tab content */}
      {subTab === 'analytics' && analytics && (
        <div className="space-y-4">
          <SpendingChart
            dailyChart={analytics.daily_chart}
            weeklyChart={analytics.weekly_chart}
            momDiff={analytics.mom_diff}
            momPct={analytics.mom_pct}
            isSpendingHigher={analytics.is_spending_higher}
            hideBalances={hideBalances}
          />

          <CategoryBreakdown
            items={analytics.category_breakdown}
            totalSpent={analytics.this_month_total}
            hideBalances={hideBalances}
          />
        </div>
      )}

      {subTab === 'transactions' && (
        <TransactionList
          transactions={transactions}
          categories={categories}
          hideBalances={hideBalances}
          onRefresh={loadData}
        />
      )}

      {subTab === 'merchants' && analytics && (
        <MerchantDrilldown
          merchants={analytics.merchant_drilldown}
          hideBalances={hideBalances}
        />
      )}
    </div>
  );
};
