import React, { useState } from 'react';
import { HeroCard } from './HeroCard';
import { SafeToSpend } from './SafeToSpend';
import { QuickMetrics } from './QuickMetrics';
import { UpcomingBillsPreview } from './UpcomingBillsPreview';
import { RecentActivity } from './RecentActivity';
import { NumericKeypadModal } from '../common/NumericKeypadModal';
import { DashboardSummary } from '../../types';

interface HomeViewProps {
  data: DashboardSummary;
  hideBalances: boolean;
  onNavigateToTab: (tab: any) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  data,
  hideBalances,
  onNavigateToTab,
}) => {
  const [keypadModal, setKeypadModal] = useState<{
    isOpen: boolean;
    title: string;
    subtitle: string;
  }>({
    isOpen: false,
    title: '',
    subtitle: '',
  });

  const handleOpenTransfer = (action: 'Transfer' | 'Deposit') => {
    setKeypadModal({
      isOpen: true,
      title: `${action} Funds`,
      subtitle: action === 'Transfer' ? 'Move cash between Checking and High-Yield Savings' : 'Simulate direct deposit to Checking',
    });
  };

  const handleConfirmAmount = (amount: number) => {
    alert(`Successfully processed: $${amount.toFixed(2)}. In a live account, this triggers an automated ACH transfer.`);
  };

  return (
    <div className="space-y-2 pb-6 animate-in fade-in duration-200">
      <HeroCard
        totalBalance={data.total_balance}
        hideBalances={hideBalances}
        accounts={data.accounts}
        onOpenTransfer={() => handleOpenTransfer('Transfer')}
        onOpenSimulator={() => onNavigateToTab('insights')}
      />

      <SafeToSpend
        safeToSpendToday={data.safe_to_spend_today}
        daysToNextInflow={data.days_to_next_inflow}
        hideBalances={hideBalances}
      />

      <QuickMetrics
        totalCash={data.total_cash}
        totalDebt={data.total_debt}
        mtdSpending={data.mtd_spending}
        monthlyBudget={data.monthly_budget}
        budgetUsedPct={data.budget_used_pct}
        hideBalances={hideBalances}
      />

      <UpcomingBillsPreview
        bills={data.upcoming_bills}
        hideBalances={hideBalances}
        onViewAllBills={() => onNavigateToTab('bills')}
      />

      <RecentActivity
        transactions={data.recent_transactions}
        hideBalances={hideBalances}
        onViewAllTransactions={() => onNavigateToTab('spending')}
      />

      <NumericKeypadModal
        isOpen={keypadModal.isOpen}
        onClose={() => setKeypadModal((prev) => ({ ...prev, isOpen: false }))}
        title={keypadModal.title}
        subtitle={keypadModal.subtitle}
        initialValue={250}
        onConfirm={handleConfirmAmount}
      />
    </div>
  );
};
