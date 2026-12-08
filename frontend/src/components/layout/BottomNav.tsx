import React from 'react';
import { Home, PieChart, Wallet, Calendar, TrendingUp, Sparkles } from 'lucide-react';
import { TabType } from '../../types';

interface BottomNavProps {
  activeTab: TabType;
  onChangeTab: (tab: TabType) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onChangeTab }) => {
  const tabs = [
    { id: 'home' as TabType, label: 'Home', icon: Home },
    { id: 'spending' as TabType, label: 'Spending', icon: PieChart },
    { id: 'budgets' as TabType, label: 'Budgets', icon: Wallet },
    { id: 'bills' as TabType, label: 'Bills', icon: Calendar },
    { id: 'portfolio' as TabType, label: 'Portfolio', icon: TrendingUp },
    { id: 'insights' as TabType, label: 'Insights', icon: Sparkles },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 max-w-md mx-auto px-3 pb-3 pt-2">
      <div className="backdrop-blur-2xl bg-[#121215]/90 border border-white/10 rounded-3xl p-1.5 shadow-2xl shadow-black/80 flex items-center justify-between">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onChangeTab(tab.id)}
              className={`relative flex-1 flex flex-col items-center justify-center py-2 px-1 rounded-2xl transition-all duration-200 ${
                isActive
                  ? 'text-white font-medium'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {isActive && (
                <div className="absolute inset-0 bg-white/[0.08] border border-white/[0.08] rounded-2xl shadow-inner shadow-white/5" />
              )}
              <div className="relative flex flex-col items-center space-y-1">
                <Icon
                  className={`w-5 h-5 transition-transform duration-200 ${
                    isActive ? 'text-accent scale-110' : 'text-neutral-400'
                  }`}
                />
                <span className={`text-[10px] tracking-tight leading-none ${isActive ? 'text-white font-semibold' : 'text-neutral-400'}`}>
                  {tab.label}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
