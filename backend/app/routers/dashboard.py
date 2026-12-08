from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import date, timedelta
from typing import Dict, Any, List
from app.database.session import get_db
from app.database.models import Account, Transaction, RecurringItem, Budget, FinancialGoal

router = APIRouter(prefix="/api", tags=["dashboard"])

@router.get("/dashboard")
def get_dashboard_summary(db: Session = Depends(get_db)) -> Dict[str, Any]:
    accounts = db.query(Account).all()
    
    total_cash = sum(a.balance for a in accounts if a.type in ["checking", "savings"])
    total_debt = sum(abs(a.balance) for a in accounts if a.type in ["credit", "loan"] and a.balance < 0)
    net_liquid_balance = total_cash - total_debt

    # Checking account for safe-to-spend
    checking_acc = next((a for a in accounts if a.type == "checking"), None)
    checking_balance = checking_acc.balance if checking_acc else 0.0

    today = date.today()
    # Month to date
    first_of_month = today.replace(day=1)
    
    # MTD Spending (negative amounts that are expenses, excluding transfers and income)
    mtd_transactions = db.query(Transaction).filter(
        Transaction.date >= first_of_month,
        Transaction.date <= today,
        Transaction.amount < 0
    ).all()
    mtd_spending = sum(abs(t.amount) for t in mtd_transactions)

    # Monthly budget total
    budgets = db.query(Budget).all()
    total_monthly_budget = sum(b.monthly_limit for b in budgets) if budgets else 3500.0

    # Upcoming bills (next 14 days)
    upcoming_limit = today + timedelta(days=14)
    upcoming_bills_query = db.query(RecurringItem).filter(
        RecurringItem.next_date >= today,
        RecurringItem.next_date <= upcoming_limit,
        RecurringItem.expected_amount < 0,
        RecurringItem.status == "active"
    ).order_by(RecurringItem.next_date.asc()).all()

    upcoming_bills = [
        {
            "id": b.id,
            "merchant": b.merchant,
            "category": b.category,
            "amount": abs(b.expected_amount),
            "next_date": b.next_date.isoformat(),
            "days_away": (b.next_date - today).days,
            "price_hike_detected": b.price_hike_detected,
            "last_amount": abs(b.last_amount) if b.last_amount else abs(b.expected_amount),
            "auto_pay": b.auto_pay
        }
        for b in upcoming_bills_query
    ]

    total_upcoming_bills_amt = sum(b["amount"] for b in upcoming_bills)

    # Safe to Spend Today calculation:
    # Formula: (Checking Balance - Scheduled Bills in Next 14 Days - Safety Buffer) / Days until next paycheck
    # Safety buffer default = $200
    days_to_paycheck = 14
    # find next salary date
    salary_item = db.query(RecurringItem).filter(
        RecurringItem.category == "Income",
        RecurringItem.expected_amount > 0
    ).first()
    if salary_item and salary_item.next_date >= today:
        days_to_paycheck = max(1, (salary_item.next_date - today).days)
    
    disposable_pool = max(0.0, checking_balance - total_upcoming_bills_amt - 200.0)
    safe_to_spend_today = round(disposable_pool / days_to_paycheck, 2)

    # Recent 8 transactions
    recent_txs = db.query(Transaction).order_by(Transaction.date.desc(), Transaction.id.desc()).limit(8).all()
    recent = [
        {
            "id": t.id,
            "date": t.date.isoformat(),
            "amount": t.amount,
            "merchant": t.merchant,
            "category": t.category,
            "account_id": t.account_id,
            "is_anomaly": t.is_anomaly,
            "anomaly_reason": t.anomaly_reason,
            "is_recurring": t.is_recurring
        }
        for t in recent_txs
    ]

    # Quick goals summary
    goals = db.query(FinancialGoal).all()
    goals_summary = [
        {
            "id": g.id,
            "title": g.title,
            "target": g.target_amount,
            "current": g.current_amount,
            "pct": round((g.current_amount / g.target_amount) * 100, 1) if g.target_amount > 0 else 0
        }
        for g in goals
    ]

    return {
        "total_balance": round(net_liquid_balance, 2),
        "total_cash": round(total_cash, 2),
        "total_debt": round(total_debt, 2),
        "safe_to_spend_today": safe_to_spend_today,
        "days_to_next_inflow": days_to_paycheck,
        "mtd_spending": round(mtd_spending, 2),
        "monthly_budget": round(total_monthly_budget, 2),
        "budget_used_pct": round((mtd_spending / total_monthly_budget) * 100, 1) if total_monthly_budget > 0 else 0,
        "accounts": [
            {
                "id": a.id,
                "name": a.name,
                "type": a.type,
                "balance": a.balance,
                "masked_number": a.masked_number,
                "institution": a.institution,
                "apy": a.apy,
                "apr": a.apr,
                "credit_limit": a.credit_limit
            }
            for a in accounts
        ],
        "upcoming_bills": upcoming_bills,
        "recent_transactions": recent,
        "goals": goals_summary,
        "is_sample_data": True
    }
