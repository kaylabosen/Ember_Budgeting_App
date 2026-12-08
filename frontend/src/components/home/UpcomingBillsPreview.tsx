import React from 'react';
import { Calendar, ChevronRight, AlertTriangle } from 'lucide-react';
import { UpcomingBill } from '../../types';

interface UpcomingBillsPreviewProps {
  bills: UpcomingBill[];
  hideBalances: boolean;
  onViewAllBills: () => void;
}

export const UpcomingBillsPreview: React.FC<UpcomingBillsPreviewProps> = ({
  bills,
  hideBalances,
  onViewAllBills,
}) => {
  return (
    <div className="px-4 py-2">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center space-x-2">
          <Calendar className="w-4 h-4 text-accent" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
            Upcoming Bills (Next 14 Days)
          </h2>
        </div>
        <button
          onClick={onViewAllBills}
          className="text-xs font-medium text-accent hover:underline flex items-center space-x-0.5"
        >
          <span>See all</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="space-y-2">
        {bills.length === 0 ? (
          <div className="rounded-2xl bg-surface border border-hairline p-4 text-center text-xs text-neutral-400">
            No bills scheduled for the next 14 days.
          </div>
        ) : (
          bills.slice(0, 4).map((bill) => (
            <div
              key={bill.id}
              className="flex items-center justify-between rounded-2xl bg-surface border border-hairline p-3 hover:border-white/15 transition-all"
            >
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-center font-bold text-xs text-neutral-300">
                  {bill.merchant.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center space-x-1.5">
                    <p className="text-xs font-semibold text-white tracking-tight truncate max-w-[140px] sm:max-w-[180px]">
                      {bill.merchant}
                    </p>
                    {bill.price_hike_detected && (
                      <span className="inline-flex items-center space-x-0.5 px-1.5 py-0.2 rounded-full bg-rose-500/15 text-rose-400 text-[9px] font-semibold border border-rose-500/20">
                        <AlertTriangle className="w-2.5 h-2.5" />
                        <span>Hike</span>
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-400">
                    Due in {bill.days_away} {bill.days_away === 1 ? 'day' : 'days'}
                    {bill.auto_pay && ' • Auto-Pay'}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-xs font-bold text-white tabular-nums">
                  {hideBalances ? '••••' : `-$${bill.amount.toFixed(2)}`}
                </p>
                <span className="text-[10px] text-neutral-400 capitalize">
                  {bill.category}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
