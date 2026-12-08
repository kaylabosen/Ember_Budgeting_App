from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import date, timedelta
from typing import Dict, Any, List
from collections import defaultdict
from app.database.session import get_db
from app.database.models import Transaction, Budget

router = APIRouter(prefix="/api/spending", tags=["spending"])

@router.get("/analytics")
def get_spending_analytics(db: Session = Depends(get_db)) -> Dict[str, Any]:
    today = date.today()
    first_of_this_month = today.replace(day=1)
    
    # Last month dates
    last_month_end = first_of_this_month - timedelta(days=1)
    first_of_last_month = last_month_end.replace(day=1)

    # 1. This Month Spending Transactions
    this_month_txs = db.query(Transaction).filter(
        Transaction.date >= first_of_this_month,
        Transaction.date <= today,
        Transaction.amount < 0
    ).all()

    # 2. Last Month Spending Transactions (up to same day of month for fair comparison)
    same_day_last_month = min(today.day, (last_month_end - first_of_last_month).days + 1)
    comparable_last_month_end = first_of_last_month + timedelta(days=same_day_last_month - 1)

    last_month_txs = db.query(Transaction).filter(
        Transaction.date >= first_of_last_month,
        Transaction.date <= comparable_last_month_end,
        Transaction.amount < 0
    ).all()

    total_spent_this_month = sum(abs(t.amount) for t in this_month_txs)
    total_spent_last_month = sum(abs(t.amount) for t in last_month_txs)

    mom_diff = total_spent_this_month - total_spent_last_month
    mom_pct = round((mom_diff / total_spent_last_month) * 100, 1) if total_spent_last_month > 0 else 0.0

    # 3. Category Breakdown
    cat_totals = defaultdict(float)
    cat_counts = defaultdict(int)
    for t in this_month_txs:
        cat_totals[t.category] += abs(t.amount)
        cat_counts[t.category] += 1

    # Fetch budgets for comparison
    budgets = {b.category: b.monthly_limit for b in db.query(Budget).all()}

    category_breakdown = []
    for cat, spent in sorted(cat_totals.items(), key=lambda x: x[1], reverse=True):
        limit = budgets.get(cat, 0.0)
        category_breakdown.append({
            "category": cat,
            "spent": round(spent, 2),
            "percentage": round((spent / total_spent_this_month) * 100, 1) if total_spent_this_month > 0 else 0,
            "budget_limit": limit,
            "budget_used_pct": round((spent / limit) * 100, 1) if limit > 0 else 0,
            "transaction_count": cat_counts[cat]
        })

    # 4. Daily Spending Bar Chart (This Month)
    daily_spend = defaultdict(float)
    for t in this_month_txs:
        daily_spend[t.date.isoformat()] += abs(t.amount)

    daily_chart = []
    cur = first_of_this_month
    while cur <= today:
        iso = cur.isoformat()
        daily_chart.append({
            "date": iso,
            "day": cur.strftime("%b %d"),
            "amount": round(daily_spend.get(iso, 0.0), 2)
        })
        cur += timedelta(days=1)

    # 5. Weekly Trend (Last 8 Weeks)
    eight_weeks_ago = today - timedelta(days=56)
    eight_weeks_txs = db.query(Transaction).filter(
        Transaction.date >= eight_weeks_ago,
        Transaction.date <= today,
        Transaction.amount < 0
    ).all()

    weekly_spend = defaultdict(float)
    for t in eight_weeks_txs:
        # group by week start (Monday)
        week_start = t.date - timedelta(days=t.date.weekday())
        weekly_spend[week_start.isoformat()] += abs(t.amount)

    weekly_chart = [
        {"week": k, "label": f"Wk of {k[5:]}", "amount": round(v, 2)}
        for k, v in sorted(weekly_spend.items())
    ]

    # 6. Merchant Drilldown (Top 10 Merchants this month)
    merchant_spend = defaultdict(float)
    merchant_tx_count = defaultdict(int)
    merchant_categories = {}
    for t in this_month_txs:
        merchant_spend[t.merchant] += abs(t.amount)
        merchant_tx_count[t.merchant] += 1
        merchant_categories[t.merchant] = t.category

    merchant_drilldown = [
        {
            "merchant": m,
            "category": merchant_categories[m],
            "total_spent": round(tot, 2),
            "transaction_count": merchant_tx_count[m],
            "avg_transaction": round(tot / merchant_tx_count[m], 2)
        }
        for m, tot in sorted(merchant_spend.items(), key=lambda x: x[1], reverse=True)[:10]
    ]

    return {
        "this_month_total": round(total_spent_this_month, 2),
        "last_month_comparable_total": round(total_spent_last_month, 2),
        "mom_diff": round(mom_diff, 2),
        "mom_pct": mom_pct,
        "is_spending_higher": mom_diff > 0,
        "category_breakdown": category_breakdown,
        "daily_chart": daily_chart,
        "weekly_chart": weekly_chart,
        "merchant_drilldown": merchant_drilldown
    }
