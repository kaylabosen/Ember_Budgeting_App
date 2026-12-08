import React from 'react';
import { Store } from 'lucide-react';
import { MerchantDrilldownItem } from '../../types';

interface MerchantDrilldownProps {
  merchants: MerchantDrilldownItem[];
  hideBalances: boolean;
}

export const MerchantDrilldown: React.FC<MerchantDrilldownProps> = ({
  merchants,
  hideBalances,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center space-x-2">
        <Store className="w-4 h-4 text-accent" />
        <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
          Top Merchants This Month
        </h3>
      </div>

      <div className="rounded-2xl bg-surface border border-hairline overflow-hidden divide-y divide-white/[0.04]">
        {merchants.map((m, idx) => (
          <div
            key={m.merchant}
            className="flex items-center justify-between p-3 hover:bg-white/[0.02] transition-colors"
          >
            <div className="flex items-center space-x-3">
              <span className="text-[11px] font-mono font-bold text-neutral-500 w-4 text-center">
                {idx + 1}
              </span>
              <div>
                <p className="text-xs font-semibold text-white tracking-tight">
                  {m.merchant}
                </p>
                <p className="text-[10px] text-neutral-400">
                  {m.category} • {m.transaction_count} {m.transaction_count === 1 ? 'order' : 'orders'} • Avg {hideBalances ? '••' : `$${m.avg_transaction.toFixed(2)}`}
                </p>
              </div>
            </div>

            <div className="text-right">
              <p className="text-xs font-bold text-white tabular-nums">
                {hideBalances ? '••••' : `$${m.total_spent.toFixed(2)}`}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
