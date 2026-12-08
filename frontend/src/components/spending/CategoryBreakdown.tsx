import React from 'react';
import { CategoryBreakdownItem } from '../../types';

interface CategoryBreakdownProps {
  items: CategoryBreakdownItem[];
  totalSpent: number;
  hideBalances: boolean;
}

const CATEGORY_COLORS: Record<string, string> = {
  Housing: '#FF6A2B',
  Groceries: '#10B981',
  Dining: '#F59E0B',
  Utilities: '#3B82F6',
  Subscriptions: '#8B5CF6',
  Transportation: '#EC4899',
  Shopping: '#06B6D4',
  'Health & Wellness': '#14B8A6',
};

export const CategoryBreakdown: React.FC<CategoryBreakdownProps> = ({
  items,
  totalSpent,
  hideBalances,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
          Spending By Category
        </h3>
        <span className="text-xs text-neutral-400">
          Total: {hideBalances ? '••••••' : `$${totalSpent.toFixed(2)}`}
        </span>
      </div>

      <div className="space-y-2.5">
        {items.map((item) => {
          const color = CATEGORY_COLORS[item.category] || '#FF6A2B';
          const isOverBudget = item.budget_limit > 0 && item.spent > item.budget_limit;

          return (
            <div
              key={item.category}
              className="rounded-2xl bg-surface border border-hairline p-3 hover:border-white/15 transition-all"
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center space-x-2">
                  <div
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <span className="text-xs font-semibold text-white">
                    {item.category}
                  </span>
                  <span className="text-[10px] text-neutral-400">
                    ({item.transaction_count} txs)
                  </span>
                </div>

                <div className="text-right">
                  <span className="text-xs font-bold text-white tabular-nums">
                    {hideBalances ? '••••' : `$${item.spent.toFixed(2)}`}
                  </span>
                  <span className="text-[11px] text-neutral-400 ml-1.5">
                    ({item.percentage}%)
                  </span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden mb-1">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, item.budget_used_pct || item.percentage)}%`,
                    backgroundColor: isOverBudget ? '#EF4444' : color,
                  }}
                />
              </div>

              {item.budget_limit > 0 && (
                <div className="flex items-center justify-between text-[10px] text-neutral-400">
                  <span>
                    Budget: {hideBalances ? '••••' : `$${item.budget_limit.toFixed(0)}`}
                  </span>
                  <span className={isOverBudget ? 'text-rose-400 font-semibold' : ''}>
                    {isOverBudget
                      ? `Over by $${(item.spent - item.budget_limit).toFixed(2)}`
                      : `${item.budget_used_pct}% used`}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
