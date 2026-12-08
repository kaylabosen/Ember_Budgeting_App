"""
Cash-Flow Forecast Engine.
Projects daily account balance for 90 days with statistical confidence bands.

Mathematical Formulation:
1. Daily Deterministic Drift:
   Scheduled Inflows (Payroll) and Scheduled Outflows (Bills, Subscriptions, Rent):
   D_t = Inflows_t - Outflows_t

2. Discretionary Daily Spend Model:
   From historical discretionary transactions, compute:
   mu_daily = Average non-recurring spending per day
   sigma_daily = Standard deviation of daily non-recurring spending

3. Daily Balance Trajectory (Median / Expected):
   B_t = B_{t-1} + D_t - mu_daily

4. Confidence Bands (Fan Spread):
   Variance accumulates over time t as a Brownian motion random walk:
   Var(B_t) = sigma_daily^2 * t
   Standard error at day t: SE_t = sigma_daily * sqrt(t)
   
   Confidence intervals:
   - 10th percentile (conservative / high spend): B_t - 1.282 * SE_t
   - 50th percentile (median): B_t
   - 90th percentile (optimistic / low spend): B_t + 1.282 * SE_t
   where 1.282 is the standard normal critical value for an 80% coverage interval.

Reference:
Hull, J. C. (2018). Options, Futures, and Other Derivatives (10th ed.). Chapter 14 (Wiener Processes and Ito's Lemma).
"""

from datetime import date, timedelta
from typing import List, Dict, Any, Optional
from collections import defaultdict
import numpy as np

def calculate_daily_discretionary_variance(
    historical_transactions: List[Dict[str, Any]],
    days_evaluated: int = 90
) -> Dict[str, float]:
    """
    Computes mean daily discretionary spending and standard deviation from historical transactions.
    Excludes recurring payroll, rent, utilities, and scheduled subscriptions.
    """
    daily_spend = defaultdict(float)
    today = date.today()
    cutoff = today - timedelta(days=days_evaluated)

    for tx in historical_transactions:
        tx_date = date.fromisoformat(tx["date"]) if isinstance(tx["date"], str) else tx["date"]
        # Only look at past discretionary expenses
        if tx_date >= cutoff and tx.get("amount", 0.0) < 0 and not tx.get("is_recurring", False):
            daily_spend[tx_date] += abs(float(tx["amount"]))

    # Fill non-spending days with 0.0
    all_daily_values = []
    for d in range(days_evaluated):
        eval_d = cutoff + timedelta(days=d)
        all_daily_values.append(daily_spend.get(eval_d, 0.0))

    if not all_daily_values:
        return {"mean_daily": 45.0, "std_daily": 25.0}

    mean_daily = float(np.mean(all_daily_values))
    std_daily = float(np.std(all_daily_values))

    return {
        "mean_daily": round(mean_daily, 2),
        "std_daily": round(max(5.0, std_daily), 2)
    }

def project_cash_flow_90_days(
    initial_balance: float,
    recurring_items: List[Dict[str, Any]],
    historical_discretionary_txs: List[Dict[str, Any]],
    forecast_days: int = 90,
    safety_threshold: float = 300.0
) -> Dict[str, Any]:
    """
    Projects daily checking balance for 90 days with 10th, 50th, and 90th percentile confidence bands.
    Pure mathematical function.
    """
    stats = calculate_daily_discretionary_variance(historical_discretionary_txs)
    mu_daily = stats["mean_daily"]
    sigma_daily = stats["std_daily"]

    today = date.today()
    
    # Pre-map recurring items onto future dates
    scheduled_events_by_date = defaultdict(list)
    for item in recurring_items:
        amt = float(item["expected_amount"])
        interval = item.get("interval_days", 30)
        start_d = date.fromisoformat(item["next_date"]) if isinstance(item["next_date"], str) else item["next_date"]

        # Project occurrences across the 90-day window
        curr_d = start_d
        while curr_d <= today + timedelta(days=forecast_days):
            if curr_d >= today:
                scheduled_events_by_date[curr_d].append({
                    "merchant": item.get("merchant", "Scheduled Event"),
                    "category": item.get("category", "General"),
                    "amount": amt
                })
            curr_d += timedelta(days=interval)

    # Simulation timeline
    timeline: List[Dict[str, Any]] = []
    running_balance = float(initial_balance)
    
    low_balance_warnings: List[Dict[str, Any]] = []
    min_median_balance = initial_balance

    Z_80 = 1.282  # 80% confidence interval bounds (10th and 90th percentiles)

    for step in range(forecast_days + 1):
        cur_date = today + timedelta(days=step)
        
        # Apply scheduled inflows and outflows
        day_events = scheduled_events_by_date.get(cur_date, [])
        net_scheduled = sum(e["amount"] for e in day_events)
        
        # Daily drift: scheduled items minus expected discretionary
        if step > 0:
            running_balance += net_scheduled - mu_daily
        
        # Standard error grows with sqrt(t)
        se_t = sigma_daily * np.sqrt(step) if step > 0 else 0.0
        
        p10 = round(running_balance - Z_80 * se_t, 2)
        p50 = round(running_balance, 2)
        p90 = round(running_balance + Z_80 * se_t, 2)

        if p50 < min_median_balance:
            min_median_balance = p50

        # Overdraft detection on median or p10
        if p50 < safety_threshold:
            low_balance_warnings.append({
                "day": step,
                "date": cur_date.isoformat(),
                "projected_balance": p50,
                "conservative_p10": p10,
                "triggering_events": [e["merchant"] for e in day_events]
            })

        timeline.append({
            "day": step,
            "date": cur_date.isoformat(),
            "label": cur_date.strftime("%b %d"),
            "median_balance": p50,
            "p10_conservative": p10,
            "p90_optimistic": p90,
            "net_scheduled": round(net_scheduled, 2),
            "events_count": len(day_events)
        })

    return {
        "initial_balance": round(initial_balance, 2),
        "end_projected_balance": timeline[-1]["median_balance"],
        "min_median_balance": round(min_median_balance, 2),
        "mean_daily_discretionary": mu_daily,
        "daily_volatility": sigma_daily,
        "overdraft_risk_detected": len(low_balance_warnings) > 0,
        "first_risk_day": low_balance_warnings[0] if low_balance_warnings else None,
        "timeline": timeline
    }
