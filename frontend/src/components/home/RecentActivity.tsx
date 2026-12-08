import React from 'react';
import { Clock, AlertTriangle, ArrowDownLeft, ChevronRight } from 'lucide-react';
import { Transaction } from '../../types';

interface RecentActivityProps {
  transactions: Transaction[];
  hideBalances: boolean;
  onViewAllTransactions: () => void;
}

export const RecentActivity: React.FC<RecentActivityProps> = ({
  transactions,
  hideBalances,
  onViewAllTransactions,
}) => {
  return (
    <div className="px-4 py-2">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center space-x-2">
          <Clock className="w-4 h-4 text-accent" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
            Recent Activity
          </h2>
        </div>
        <button
          onClick={onViewAllTransactions}
          className="text-xs font-medium text-accent hover:underline flex items-center space-x-0.5"
        >
          <span>All transactions</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="space-y-2">
        {transactions.map((t) => {
          const isIncome = t.amount > 0;
          return (
            <div
              key={t.id}
              className={`flex items-center justify-between rounded-2xl bg-surface border p-3 transition-all ${
                t.is_anomaly
                  ? 'border-amber-500/30 bg-amber-500/[0.03]'
                  : 'border-hairline hover:border-white/15'
              }`}
            >
              <div className="flex items-center space-x-3">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    isIncome
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-white/[0.04] text-neutral-300'
                  }`}
                >
                  {isIncome ? (
                    <ArrowDownLeft className="w-4 h-4" />
                  ) : (
                    <span className="font-bold text-xs">
                      {t.merchant.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center space-x-1.5">
                    <p className="text-xs font-semibold text-white tracking-tight truncate max-w-[150px] sm:max-w-[190px]">
                      {t.merchant}
                    </p>
                    {t.is_anomaly && (
                      <span
                        className="inline-flex items-center space-x-0.5 px-1.5 py-0.2 rounded-full bg-amber-500/15 text-amber-400 text-[9px] font-semibold border border-amber-500/30"
                        title={t.anomaly_reason || "Unusual transaction"}
                      >
                        <AlertTriangle className="w-2.5 h-2.5" />
                        <span>Anomaly</span>
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-400">
                    {t.category} • {t.date}
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p
                  className={`text-xs font-bold tabular-nums ${
                    isIncome ? 'text-emerald-400' : 'text-white'
                  }`}
                >
                  {hideBalances
                    ? '••••'
                    : isIncome
                    ? `+$${t.amount.toFixed(2)}`
                    : `-$${Math.abs(t.amount).toFixed(2)}`}
                </p>
                {t.is_recurring && (
                  <span className="text-[9px] text-accent/80 font-medium uppercase tracking-wider">
                    Recurring
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
