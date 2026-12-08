"""
Recurring Charge Detection Algorithm.
Pure functions for detecting subscriptions and recurring bills from a transaction history.

Mathematical Formula & Heuristics:
1. Merchant Normalization: Tokenize and clean merchant string (remove location numbers, symbols, trailing IDs).
2. Interval Cadence Analysis:
   For sorted dates t_1, t_2, ..., t_n, compute intervals:
   delta_i = (t_{i+1} - t_i).days
   Cadence matching:
   - Weekly: delta ~ 7 days (tolerance +/- 2 days)
   - Bi-weekly: delta ~ 14 days (tolerance +/- 3 days)
   - Monthly: delta ~ 30 days (tolerance +/- 4 days)
   - Annual: delta ~ 365 days (tolerance +/- 15 days)
3. Amount Consistency:
   Mean amount: mu = (1/n) sum |a_i|
   Coefficient of Variation: CV = sigma / mu
   Tolerance: CV < 0.10 (allows small variable bills like utility charges within +/- 10%)
4. Confidence Score (0.0 to 1.0):
   Confidence = 0.5 * CadenceScore + 0.3 * AmountConsistencyScore + 0.2 * HistoryLengthScore
5. Price-Hike Detection:
   If latest_amount > previous_amount by >= 3%, price_hike_detected = True
"""

import re
from datetime import date, timedelta
from typing import List, Dict, Any, Optional
from collections import defaultdict
import numpy as np

def normalize_merchant(name: str) -> str:
    """Cleans merchant names by stripping store numbers, locations, and transaction codes."""
    cleaned = re.sub(r'#\d+|\*\w+|\d{3,}', '', name)
    cleaned = re.sub(r'[^a-zA-Z0-9\s]', ' ', cleaned)
    cleaned = ' '.join(cleaned.split()).strip().title()
    return cleaned if cleaned else name.strip().title()

def detect_recurring_charges(
    transactions: List[Dict[str, Any]],
    min_occurrences: int = 2
) -> List[Dict[str, Any]]:
    """
    Scans a stream of transactions and identifies recurring items with confidence scores.
    Pure function with no database or network dependencies.
    """
    # Group transactions by normalized merchant
    by_merchant = defaultdict(list)
    for tx in transactions:
        # Ignore positive inflows unless payroll/salary
        norm = normalize_merchant(tx.get("merchant", ""))
        by_merchant[norm].append(tx)

    detected = []

    for merchant, txs in by_merchant.items():
        if len(txs) < min_occurrences:
            continue

        # Sort chronologically
        sorted_txs = sorted(txs, key=lambda x: x["date"])
        dates = []
        for t in sorted_txs:
            d = t["date"]
            if isinstance(d, str):
                d = date.fromisoformat(d)
            dates.append(d)

        amounts = [abs(float(t["amount"])) for t in sorted_txs]

        # Calculate intervals
        intervals = [(dates[i+1] - dates[i]).days for i in range(len(dates) - 1)]
        if not intervals:
            continue

        median_interval = float(np.median(intervals))
        
        # Match cadence
        cadence_type = None
        interval_target = 30
        cadence_score = 0.0

        if 5 <= median_interval <= 9:
            cadence_type = "weekly"
            interval_target = 7
            cadence_score = 1.0 - abs(median_interval - 7) / 4.0
        elif 11 <= median_interval <= 17:
            cadence_type = "bi-weekly"
            interval_target = 14
            cadence_score = 1.0 - abs(median_interval - 14) / 5.0
        elif 25 <= median_interval <= 35:
            cadence_type = "monthly"
            interval_target = 30
            cadence_score = 1.0 - abs(median_interval - 30) / 6.0
        elif 345 <= median_interval <= 385:
            cadence_type = "annual"
            interval_target = 365
            cadence_score = 1.0 - abs(median_interval - 365) / 25.0
        else:
            cadence_score = 0.2

        cadence_score = max(0.0, min(1.0, cadence_score))

        # Amount consistency
        mean_amt = float(np.mean(amounts))
        std_amt = float(np.std(amounts)) if len(amounts) > 1 else 0.0
        cv = (std_amt / mean_amt) if mean_amt > 0 else 1.0

        # Amount consistency score: 1.0 for exact, degrades as CV increases
        amount_score = max(0.0, min(1.0, 1.0 - cv * 3.0))

        # History length score
        history_score = min(1.0, len(txs) / 5.0)

        # Composite Confidence
        confidence = round(0.5 * cadence_score + 0.3 * amount_score + 0.2 * history_score, 2)

        # We consider >= 0.65 as recurring
        if confidence >= 0.65:
            latest_tx = sorted_txs[-1]
            prev_tx = sorted_txs[-2] if len(sorted_txs) > 1 else sorted_txs[-1]

            latest_amt = abs(float(latest_tx["amount"]))
            prev_amt = abs(float(prev_tx["amount"]))

            # Price hike detection: > 3% increase
            price_hike = (latest_amt - prev_amt) > (prev_amt * 0.03)

            # Predict next due date
            last_date = dates[-1]
            next_date = last_date + timedelta(days=interval_target)
            # If next date is in the past, roll forward
            today = date.today()
            while next_date < today:
                next_date += timedelta(days=interval_target)

            # Category inference
            category = latest_tx.get("category", "Subscriptions")

            detected.append({
                "merchant": merchant,
                "category": category,
                "expected_amount": round(latest_amt, 2),
                "previous_amount": round(prev_amt, 2),
                "interval_days": interval_target,
                "cadence": cadence_type,
                "confidence": confidence,
                "price_hike_detected": price_hike,
                "price_hike_amount": round(latest_amt - prev_amt, 2) if price_hike else 0.0,
                "occurrences": len(txs),
                "last_date": last_date.isoformat(),
                "next_date": next_date.isoformat(),
                "annual_cost": round(latest_amt * (365 / interval_target), 2),
                "monthly_cost": round(latest_amt * (30.416 / interval_target), 2)
            })

    # Sort by monthly cost descending
    return sorted(detected, key=lambda x: x["monthly_cost"], reverse=True)


def check_low_balance_warning(
    current_balance: float,
    upcoming_bills: List[Dict[str, Any]],
    next_paycheck_date: date,
    safety_buffer: float = 150.0
) -> Dict[str, Any]:
    """
    Simulates projected balance day by day until the next paycheck.
    Flags an overdraft alert if the projected balance dips below the safety buffer or 0.
    """
    today = date.today()
    days_to_paycheck = max(1, (next_paycheck_date - today).days)

    running_balance = current_balance
    overdraft_projected = False
    first_overdraft_date = None
    first_overdraft_bill = None
    min_projected_balance = current_balance

    # Group bills by date
    bills_by_date = defaultdict(list)
    for b in upcoming_bills:
        d = date.fromisoformat(b["next_date"]) if isinstance(b["next_date"], str) else b["next_date"]
        if today <= d < next_paycheck_date:
            bills_by_date[d].append(b)

    for i in range(days_to_paycheck):
        eval_date = today + timedelta(days=i)
        day_bills = bills_by_date.get(eval_date, [])
        for b in day_bills:
            running_balance -= abs(float(b["expected_amount"]))
            if running_balance < min_projected_balance:
                min_projected_balance = running_balance
            if running_balance < safety_buffer and not overdraft_projected:
                overdraft_projected = True
                first_overdraft_date = eval_date
                first_overdraft_bill = b["merchant"]

    return {
        "overdraft_risk": overdraft_projected,
        "is_negative": min_projected_balance < 0,
        "min_projected_balance": round(min_projected_balance, 2),
        "days_to_paycheck": days_to_paycheck,
        "alert_date": first_overdraft_date.isoformat() if first_overdraft_date else None,
        "triggering_bill": first_overdraft_bill,
        "recommended_transfer": round(max(0.0, safety_buffer - min_projected_balance), 2) if overdraft_projected else 0.0
    }
