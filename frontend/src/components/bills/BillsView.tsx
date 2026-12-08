import React, { useState, useEffect } from 'react';
import {
  Calendar,
  AlertTriangle,
  Sparkles,
  Pause,
  Play,
  Trash2,
  ShieldAlert,
} from 'lucide-react';
import { BillsSummary } from '../../types';
import { fetchBills, triggerRecurringDetection, updateBillStatus } from '../../api/client';

interface BillsViewProps {
  hideBalances: boolean;
}

export const BillsView: React.FC<BillsViewProps> = ({ hideBalances }) => {
  const [data, setData] = useState<BillsSummary | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadBills = async () => {
    try {
      setIsLoading(true);
      const res = await fetchBills();
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadBills();
  }, []);

  const handleRunDetection = async () => {
    setIsDetecting(true);
    try {
      const res = await triggerRecurringDetection();
      alert(res.message);
      await loadBills();
    } catch (err: any) {
      alert(err.message || 'Detection failed');
    } finally {
      setIsDetecting(false);
    }
  };

  const handleStatusChange = async (billId: number, newStatus: 'active' | 'paused' | 'canceled') => {
    try {
      await updateBillStatus(billId, newStatus);
      await loadBills();
    } catch (err: any) {
      alert(err.message || 'Failed to update status');
    }
  };

  if (isLoading && !data) {
    return (
      <div className="flex items-center justify-center p-12 text-neutral-400 text-xs">
        <div className="w-5 h-5 rounded-full border-2 border-accent border-t-transparent animate-spin mr-2" />
        <span>Analyzing recurring subscriptions and cash flow timing...</span>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="px-4 py-3 space-y-4 pb-8 animate-in fade-in duration-200">
      {/* Header & Auto-Detect Button */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-white tracking-tight">Bills & Subscriptions</h2>
          <p className="text-xs text-neutral-400">Recurring cadence detection & calendar</p>
        </div>

        <button
          onClick={handleRunDetection}
          disabled={isDetecting}
          className="flex items-center space-x-1 py-1.5 px-3 rounded-xl bg-accent text-white font-semibold text-xs hover:bg-accent-hover transition-all shadow-md shadow-accent/20"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{isDetecting ? 'Scanning...' : 'Auto-Detect'}</span>
        </button>
      </div>

      {/* Low-Balance / Overdraft Risk Warning Banner */}
      {data.low_balance_alert?.overdraft_risk && (
        <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-4 space-y-2 text-xs">
          <div className="flex items-center space-x-2 text-rose-400 font-bold">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>Low-Balance Overdraft Warning Detected!</span>
          </div>
          <p className="text-neutral-300">
            A projected bill (<span className="text-white font-semibold">{data.low_balance_alert.triggering_bill}</span>) on {data.low_balance_alert.alert_date} would reduce your Checking balance to{' '}
            <span className="font-bold text-rose-400">{hideBalances ? '••••' : `$${data.low_balance_alert.min_projected_balance.toFixed(2)}`}</span> before your next paycheck in {data.low_balance_alert.days_to_paycheck} days.
          </p>
          <div className="flex items-center justify-between pt-1 text-[11px]">
            <span className="text-neutral-400">Recommended proactive transfer:</span>
            <span className="font-bold text-white bg-rose-500/20 px-2 py-0.5 rounded-lg border border-rose-500/30">
              {hideBalances ? '••••' : `+$${data.low_balance_alert.recommended_transfer.toFixed(2)} from Savings`}
            </span>
          </div>
        </div>
      )}

      {/* Price Hike Warning Alert */}
      {data.price_hikes.length > 0 && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs space-y-1.5">
          <div className="flex items-center space-x-2 text-amber-400 font-bold">
            <AlertTriangle className="w-4 h-4" />
            <span>Subscription Price Hike Flagged</span>
          </div>
          {data.price_hikes.map((hike) => (
            <p key={hike.id} className="text-neutral-300">
              <span className="font-semibold text-white">{hike.merchant}</span> increased by{' '}
              <span className="text-amber-400 font-bold">+${hike.difference.toFixed(2)}/mo</span> (from ${hike.previous_amount.toFixed(2)} to ${hike.current_amount.toFixed(2)}).
            </p>
          ))}
        </div>
      )}

      {/* Monthly & Annual Cost Totals */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-surface border border-hairline p-3.5">
          <span className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider block mb-1">
            Monthly Recurring
          </span>
          <p className="text-lg font-bold text-white tabular-nums">
            {hideBalances ? '••••••' : `$${data.monthly_total.toFixed(2)}`}
          </p>
          <p className="text-[10px] text-neutral-400 mt-0.5">{data.total_active_count} active subscriptions</p>
        </div>

        <div className="rounded-2xl bg-surface border border-hairline p-3.5">
          <span className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider block mb-1">
            Annualized Cost
          </span>
          <p className="text-lg font-bold text-white tabular-nums">
            {hideBalances ? '••••••' : `$${data.annual_total.toFixed(0)}`}
          </p>
          <p className="text-[10px] text-neutral-400 mt-0.5">Projected for 12 months</p>
        </div>
      </div>

      {/* View Switcher: List vs Calendar */}
      <div className="flex items-center p-1 rounded-2xl bg-[#17171A] border border-hairline">
        <button
          onClick={() => setViewMode('list')}
          className={`flex-1 flex items-center justify-center space-x-1.5 py-2 rounded-xl text-xs font-semibold transition-all ${
            viewMode === 'list'
              ? 'bg-white text-black shadow-sm'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <span>Subscriptions List ({data.items.length})</span>
        </button>

        <button
          onClick={() => setViewMode('calendar')}
          className={`flex-1 flex items-center justify-center space-x-1.5 py-2 rounded-xl text-xs font-semibold transition-all ${
            viewMode === 'calendar'
              ? 'bg-white text-black shadow-sm'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Bill Calendar</span>
        </button>
      </div>

      {/* BILL CALENDAR VIEW */}
      {viewMode === 'calendar' && (
        <div className="rounded-2xl bg-surface border border-hairline p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
              Days of the Month (1 - 31)
            </span>
            <span className="text-[11px] text-neutral-400">Click a day to view bills</span>
          </div>

          {/* Calendar Grid 1 to 31 */}
          <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
            {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
              const dayBills = data.calendar_by_day[day] || [];
              const hasBills = dayBills.length > 0;
              const isSelected = selectedDay === day;

              return (
                <button
                  key={day}
                  onClick={() => setSelectedDay(isSelected ? null : day)}
                  className={`p-2 rounded-xl flex flex-col items-center justify-between h-14 transition-all relative border ${
                    isSelected
                      ? 'bg-accent/20 border-accent text-white font-bold'
                      : hasBills
                      ? 'bg-white/[0.04] border-white/10 hover:border-white/20 text-neutral-200'
                      : 'bg-black/20 border-white/[0.02] text-neutral-600'
                  }`}
                >
                  <span className="text-[11px] font-mono">{day}</span>
                  {hasBills && (
                    <div className="w-full flex items-center justify-center space-x-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                      {dayBills.length > 1 && (
                        <span className="text-[9px] font-bold text-accent">+{dayBills.length - 1}</span>
                      )}
                    </div>
                  )}
                  {hasBills && (
                    <span className="text-[9px] text-neutral-400 tabular-nums">
                      {hideBalances ? '••' : `$${dayBills.reduce((acc, b) => acc + b.amount, 0).toFixed(0)}`}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected day drilldown */}
          {selectedDay && (
            <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2 mt-2">
              <span className="text-xs font-bold text-white block">
                Bills Due on Day {selectedDay}:
              </span>
              {(data.calendar_by_day[selectedDay] || []).map((b) => (
                <div key={b.id} className="flex items-center justify-between text-xs py-1 border-b border-white/5 last:border-0">
                  <span className="text-neutral-200 font-medium">{b.merchant}</span>
                  <span className="text-accent font-bold tabular-nums">
                    {hideBalances ? '••••' : `$${b.amount.toFixed(2)}`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* BILLS LIST VIEW & ACTION TRACKER */}
      {viewMode === 'list' && (
        <div className="space-y-2.5">
          {data.items.map((bill) => {
            const isPaused = bill.status === 'paused';
            const isCanceled = bill.status === 'canceled';

            return (
              <div
                key={bill.id}
                className={`rounded-2xl bg-surface border p-3.5 transition-all space-y-2.5 ${
                  isCanceled
                    ? 'opacity-40 border-hairline'
                    : isPaused
                    ? 'border-amber-500/20 bg-amber-500/[0.02]'
                    : 'border-hairline hover:border-white/15'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3">
                    <div className="w-9 h-9 rounded-xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-center font-bold text-xs text-neutral-300">
                      {bill.merchant.slice(0, 2).toUpperCase()}
                    </div>

                    <div>
                      <div className="flex items-center space-x-1.5 flex-wrap">
                        <span className="text-xs font-bold text-white tracking-tight">
                          {bill.merchant}
                        </span>
                        {bill.price_hike_detected && (
                          <span className="px-1.5 py-0.2 rounded-full bg-rose-500/15 text-rose-400 text-[9px] font-semibold border border-rose-500/20">
                            Price Hike
                          </span>
                        )}
                        <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/10 text-emerald-400 text-[9px] font-medium">
                          {Math.round(bill.confidence * 100)}% recurring
                        </span>
                      </div>

                      <p className="text-[11px] text-neutral-400 mt-0.5">
                        {bill.category} • Every {bill.interval_days}d • Due in {bill.days_away}d
                        {bill.auto_pay && ' • Auto-Pay'}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-white tabular-nums">
                      {hideBalances ? '••••' : `-$${bill.amount.toFixed(2)}`}
                    </p>
                    <span className={`text-[10px] font-semibold uppercase tracking-wider block mt-0.5 ${
                      isCanceled ? 'text-neutral-500' : isPaused ? 'text-amber-400' : 'text-emerald-400'
                    }`}>
                      {bill.status}
                    </span>
                  </div>
                </div>

                {/* Cancel / Pause Action Tracker Buttons */}
                <div className="flex items-center justify-between pt-2 border-t border-white/[0.04] text-xs">
                  <span className="text-[11px] text-neutral-400">Action Tracker:</span>

                  <div className="flex items-center space-x-1.5">
                    {bill.status !== 'active' && (
                      <button
                        onClick={() => handleStatusChange(bill.id, 'active')}
                        className="flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-[11px] font-medium"
                      >
                        <Play className="w-2.5 h-2.5" />
                        <span>Resume</span>
                      </button>
                    )}

                    {bill.status === 'active' && (
                      <button
                        onClick={() => handleStatusChange(bill.id, 'paused')}
                        className="flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-[11px] font-medium"
                      >
                        <Pause className="w-2.5 h-2.5" />
                        <span>Pause</span>
                      </button>
                    )}

                    {bill.status !== 'canceled' && (
                      <button
                        onClick={() => handleStatusChange(bill.id, 'canceled')}
                        className="flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-[11px] font-medium"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                        <span>Cancel</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
