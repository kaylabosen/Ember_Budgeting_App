import React from 'react';
import { CreditCard, ArrowUpRight, ArrowDownLeft, Sliders, ShieldCheck } from 'lucide-react';
import { Account } from '../../types';

interface HeroCardProps {
  totalBalance: number;
  hideBalances: boolean;
  accounts: Account[];
  onOpenTransfer?: () => void;
  onOpenSimulator?: () => void;
}

export const HeroCard: React.FC<HeroCardProps> = ({
  totalBalance,
  hideBalances,
  accounts,
  onOpenTransfer,
  onOpenSimulator,
}) => {
  const checking = accounts.find((a) => a.type === 'checking');
  const maskedCard = checking?.masked_number || '•••• 8492';

  const formattedAmount = hideBalances
    ? '••••••••'
    : new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
      }).format(totalBalance);

  return (
    <div className="px-4 pt-3 pb-2">
      <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#E5372B] via-[#F25424] to-[#FF7A2F] p-6 text-white shadow-hero border border-white/20">
        {/* Subtle decorative glow & pattern */}
        <div className="absolute top-0 right-0 -mt-6 -mr-6 w-36 h-36 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -mb-8 -ml-8 w-32 h-32 bg-black/20 rounded-full blur-xl pointer-events-none" />

        {/* Card Header */}
        <div className="flex items-center justify-between mb-4 relative z-10">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-white/80">
              Net Liquid Balance
            </span>
            <div className="flex items-center space-x-1 px-2 py-0.5 rounded-full bg-black/20 backdrop-blur-md text-[10px] text-white/90">
              <ShieldCheck className="w-3 h-3 text-emerald-300" />
              <span>FDIC Insured</span>
            </div>
          </div>
          <CreditCard className="w-5 h-5 text-white/80" />
        </div>

        {/* Big Balance Number */}
        <div className="mb-6 relative z-10">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums text-white drop-shadow-sm">
            {formattedAmount}
          </h1>
          <p className="text-xs text-white/80 mt-1 flex items-center space-x-2">
            <span>Primary: {checking?.name || 'Checking'}</span>
            <span>•</span>
            <span className="font-mono">{maskedCard}</span>
          </p>
        </div>

        {/* Action Pills */}
        <div className="flex items-center space-x-2 relative z-10">
          <button
            onClick={onOpenTransfer}
            className="flex-1 flex items-center justify-center space-x-1.5 py-2.5 px-3 rounded-xl bg-white text-black font-semibold text-xs hover:bg-neutral-100 active:scale-95 transition-all shadow-md shadow-black/10"
          >
            <ArrowUpRight className="w-4 h-4 text-accent" />
            <span>Transfer</span>
          </button>

          <button
            onClick={onOpenTransfer}
            className="flex-1 flex items-center justify-center space-x-1.5 py-2.5 px-3 rounded-xl bg-black/30 backdrop-blur-md text-white font-semibold text-xs hover:bg-black/40 active:scale-95 transition-all border border-white/20"
          >
            <ArrowDownLeft className="w-4 h-4 text-emerald-300" />
            <span>Deposit</span>
          </button>

          <button
            onClick={onOpenSimulator}
            className="p-2.5 rounded-xl bg-black/30 backdrop-blur-md text-white hover:bg-black/40 active:scale-95 transition-all border border-white/20"
            title="What-if simulator"
          >
            <Sliders className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>
    </div>
  );
};
