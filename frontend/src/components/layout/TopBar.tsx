import React, { useState } from 'react';
import { Eye, EyeOff, Flame, RefreshCw, AlertCircle, Database, Trash2 } from 'lucide-react';

interface TopBarProps {
  hideBalances: boolean;
  onToggleHideBalances: () => void;
  isSampleData: boolean;
  onReseed: () => void;
  onReset: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  hideBalances,
  onToggleHideBalances,
  isSampleData,
  onReseed,
  onReset,
}) => {
  const [showMenu, setShowMenu] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-xl bg-[#0B0B0D]/80 border-b border-white/[0.08] px-4 py-3">
      <div className="flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#E5372B] to-[#FF7A2F] flex items-center justify-center shadow-lg shadow-orange-500/20">
            <Flame className="w-5 h-5 text-white fill-white/20" />
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-white via-white to-neutral-400 bg-clip-text text-transparent">
                Ember
              </span>
              <span className="text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded-full bg-accent/15 text-accent border border-accent/25">
                Pro
              </span>
            </div>
          </div>
        </div>

        {/* Actions & Badges */}
        <div className="flex items-center space-x-2">
          {isSampleData && (
            <div
              className="flex items-center space-x-1 px-2 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-medium cursor-help"
              title="Running on realistic seeded synthetic data. Live APIs will augment when configured."
            >
              <Database className="w-3 h-3 text-amber-400" />
              <span className="hidden sm:inline">Sample Data</span>
            </div>
          )}

          {/* Privacy Toggle */}
          <button
            onClick={onToggleHideBalances}
            className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] active:scale-95 transition-all text-neutral-400 hover:text-white border border-white/[0.06]"
            aria-label={hideBalances ? "Show balances" : "Hide balances"}
            title={hideBalances ? "Show balances" : "Hide balances"}
          >
            {hideBalances ? (
              <EyeOff className="w-4 h-4 text-accent" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>

          {/* Reseed / Settings Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] active:scale-95 transition-all text-neutral-400 hover:text-white border border-white/[0.06]"
              title="Data settings"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            {showMenu && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setShowMenu(false)}
                />
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-[#17171A] border border-white/10 shadow-2xl p-2 z-40 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-3 py-2 border-b border-white/[0.06] mb-1">
                    <p className="text-xs font-semibold text-white">Data Management</p>
                    <p className="text-[11px] text-neutral-400">Offline-ready sandbox</p>
                  </div>

                  <button
                    onClick={() => {
                      setShowMenu(false);
                      onReseed();
                    }}
                    className="w-full flex items-center space-x-2.5 px-3 py-2 text-left text-xs font-medium rounded-xl hover:bg-white/[0.06] text-neutral-200 transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-accent" />
                    <span>Reset to 6-Mo Sample Data</span>
                  </button>

                  <a
                    href="/api/export/csv"
                    download="ember_transactions.csv"
                    className="w-full flex items-center space-x-2.5 px-3 py-2 text-left text-xs font-medium rounded-xl hover:bg-white/[0.06] text-neutral-200 transition-colors"
                    onClick={() => setShowMenu(false)}
                  >
                    <Database className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Export All Data (CSV)</span>
                  </a>

                  <button
                    onClick={() => {
                      setShowMenu(false);
                      if (confirm("Are you sure you want to securely wipe all transactions and account data?")) {
                        onReset();
                      }
                    }}
                    className="w-full flex items-center space-x-2.5 px-3 py-2 text-left text-xs font-medium rounded-xl hover:bg-rose-500/10 text-rose-400 transition-colors mt-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete All Data</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Trust & Non-Advice Disclaimer Banner */}
      <div className="mt-2 flex items-center justify-between text-[11px] text-neutral-400 px-1">
        <div className="flex items-center space-x-1.5">
          <AlertCircle className="w-3 h-3 text-neutral-400 shrink-0" />
          <span>Educational FinTech Prototype — Not Financial Advice</span>
        </div>
      </div>
    </header>
  );
};
