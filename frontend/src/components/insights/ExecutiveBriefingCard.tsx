import React, { useState } from 'react';
import { Sparkles, ArrowRight, ChevronDown, ChevronUp, BookOpen, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface NextBestAction {
  id: string;
  title: string;
  category: string;
  annual_dollar_impact: number;
  difficulty: string;
  impact_type: string;
  description: string;
  button_label: string;
  target_tab: string;
}

interface WeeklyBriefing {
  title: string;
  date_generated: string;
  pace_status: string;
  pace_color: string;
  pacing_pct: number;
  savings_rate_pct: number;
  executive_takeaway: string;
  sections: Array<{
    headline: string;
    detail: string;
    metric: string;
    status: string;
  }>;
}

interface ExecutiveBriefingCardProps {
  briefing: WeeklyBriefing;
  actions: NextBestAction[];
  onActionClick?: (tab: string) => void;
}

export const ExecutiveBriefingCard: React.FC<ExecutiveBriefingCardProps> = ({
  briefing,
  actions,
  onActionClick,
}) => {
  const [showMath, setShowMath] = useState(false);
  const [completedActions, setCompletedActions] = useState<string[]>([]);

  const toggleActionDone = (id: string) => {
    setCompletedActions((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  };

  const totalActionImpact = actions.reduce((sum, a) => sum + a.annual_dollar_impact, 0);

  return (
    <div className="rounded-3xl bg-[#17171A] border border-white/[0.08] p-5 shadow-2xl relative overflow-hidden space-y-5">
      {/* Glow highlight */}
      <div className="absolute top-0 right-0 w-48 h-48 bg-accent/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex items-start justify-between relative z-10">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-1.5 rounded-xl bg-accent/20 border border-accent/30 text-accent">
              <Sparkles className="w-4 h-4" />
            </span>
            <h3 className="text-base font-bold text-white tracking-tight">Executive Financial Briefing</h3>
          </div>
          <p className="text-[11px] text-neutral-400 mt-0.5">
            Deterministic rule-based weekly brief • {briefing.date_generated}
          </p>
        </div>

        <button
          onClick={() => setShowMath(!showMath)}
          className="flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs text-neutral-300 transition-colors"
        >
          <BookOpen className="w-3.5 h-3.5 text-accent" />
          <span>Decision Logic</span>
          {showMath ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Decision Logic Drawer */}
      <AnimatePresence>
        {showMath && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden rounded-2xl bg-[#0B0B0D] border border-white/[0.06] p-4 text-xs space-y-2 text-neutral-300"
          >
            <p className="font-semibold text-white">Next Best Action Prioritization Hierarchy:</p>
            <ul className="list-disc pl-4 space-y-1 text-neutral-400 text-[11px]">
              <li>
                <strong className="text-white">Tier 1: Toxic High-APR Debt Elimination</strong> — Paying off &gt;15% APR balances yields a guaranteed risk-free return equal to the APR (Brealey &amp; Myers).
              </li>
              <li>
                <strong className="text-white">Tier 2: Idle Cash Yield Arbitrage</strong> — Sweeping checking cash above 1-month buffer to HYSA/Treasuries captures risk-free spread with zero credit risk.
              </li>
              <li>
                <strong className="text-white">Tier 3: Subscription &amp; Fee Leakage Pruning</strong> — Eliminating stealth price hikes produces recurring direct expense reductions.
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Executive Takeaway Box */}
      <div className="rounded-2xl bg-white/[0.03] border border-white/[0.06] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
            Pacing Status
          </span>
          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
              briefing.pace_color === 'emerald'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                : briefing.pace_color === 'amber'
                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25'
                : 'bg-rose-500/15 text-rose-400 border border-rose-500/25'
            }`}
          >
            {briefing.pace_status}
          </span>
        </div>

        <p className="text-xs text-neutral-200 leading-relaxed">
          {briefing.executive_takeaway}
        </p>

        {/* 3 Metric Mini Cards */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          {briefing.sections.map((sec, idx) => (
            <div
              key={idx}
              className="rounded-xl bg-[#0B0B0D] border border-white/[0.04] p-2.5 flex flex-col justify-between"
            >
              <span className="text-[10px] text-neutral-400 truncate">{sec.headline}</span>
              <span className="text-xs font-bold text-white mt-1 truncate">{sec.metric}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Top 3 Next Best Actions */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-300">
              Top 3 Next Best Actions
            </h4>
            <p className="text-[11px] text-neutral-400">Ranked by estimated annual dollar impact</p>
          </div>
          <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
            +${totalActionImpact.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/yr potential
          </span>
        </div>

        <div className="space-y-2.5">
          {actions.map((act, index) => {
            const isDone = completedActions.includes(act.id);
            return (
              <div
                key={act.id}
                className={`rounded-2xl p-3.5 border transition-all ${
                  isDone
                    ? 'bg-emerald-500/[0.04] border-emerald-500/20 opacity-70'
                    : 'bg-[#0B0B0D] border-white/[0.08] hover:border-white/15'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start space-x-2.5 flex-1">
                    <button
                      onClick={() => toggleActionDone(act.id)}
                      className={`mt-0.5 p-1 rounded-full transition-colors ${
                        isDone ? 'text-emerald-400 bg-emerald-500/20' : 'text-neutral-400 hover:text-white bg-white/5'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-bold text-white tracking-tight">
                          #{index + 1} {act.title}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-white/5 text-neutral-400 font-medium">
                          {act.difficulty}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-400 mt-1 leading-relaxed">
                        {act.description}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-xs font-extrabold text-emerald-400 font-mono">
                      +${act.annual_dollar_impact.toFixed(2)}
                    </span>
                    <span className="block text-[10px] text-neutral-400">/year</span>
                  </div>
                </div>

                {onActionClick && (
                  <div className="mt-3 pt-2 border-t border-white/[0.04] flex justify-end">
                    <button
                      onClick={() => onActionClick(act.target_tab)}
                      className="flex items-center space-x-1.5 text-xs font-semibold text-accent hover:text-orange-400 transition-colors"
                    >
                      <span>{act.button_label}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
