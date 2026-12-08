from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Dict, Any, List, Optional
from datetime import date
from app.database.session import get_db
from app.database.models import Account, Transaction, RecurringItem, Budget, FinancialGoal
from app.calculations.tvm import (
    calculate_future_value,
    calculate_present_value,
    calculate_required_payment,
    generate_compound_growth_comparison
)
from app.calculations.cashflow import project_cash_flow_90_days
from app.calculations.monte_carlo import simulate_monte_carlo_goal
from app.calculations.debt_payoff import simulate_debt_payoff
from app.calculations.anomaly import detect_category_outliers_zscore, detect_duplicate_charges
from app.calculations.health_score import compute_financial_health_score, compute_emergency_runway

router = APIRouter(prefix="/api/quantitative", tags=["quantitative"])

class TVMRequest(BaseModel):
    present_value: float = 10000.0
    monthly_payment: float = 500.0
    annual_rate: float = 0.07
    years: int = 10

class MonteCarloRequest(BaseModel):
    target_amount: float = 100000.0
    current_amount: float = 15000.0
    monthly_contribution: float = 1000.0
    years: float = 5.0
    expected_return: float = 0.07
    volatility: float = 0.15
    is_inflation_adjusted: bool = True

class DebtPayoffRequest(BaseModel):
    extra_payment: float = 250.0

@router.post("/tvm/growth")
def get_tvm_growth_comparison(req: TVMRequest):
    fv = calculate_future_value(
        present_value=req.present_value,
        periodic_payment=req.monthly_payment,
        annual_rate=req.annual_rate,
        years=req.years
    )
    comparison = generate_compound_growth_comparison(
        present_value=req.present_value,
        monthly_payment=req.monthly_payment,
        annual_rate=req.annual_rate,
        years=req.years
    )
    return {
        "future_value": fv,
        "parameters": req.dict(),
        "comparison": comparison
    }

@router.get("/cashflow")
def get_cashflow_forecast(
    days: int = Query(90, ge=30, le=180),
    db: Session = Depends(get_db)
):
    checking = db.query(Account).filter(Account.type == "checking").first()
    checking_balance = checking.balance if checking else 4500.0

    recurring = db.query(RecurringItem).all()
    rec_dicts = [
        {
            "merchant": r.merchant,
            "category": r.category,
            "expected_amount": r.expected_amount,
            "interval_days": r.interval_days,
            "next_date": r.next_date
        }
        for r in recurring
    ]

    txs = db.query(Transaction).all()
    tx_dicts = [
        {
            "merchant": t.merchant,
            "category": t.category,
            "amount": t.amount,
            "date": t.date,
            "is_recurring": t.is_recurring
        }
        for t in txs
    ]

    forecast = project_cash_flow_90_days(
        initial_balance=checking_balance,
        recurring_items=rec_dicts,
        historical_discretionary_txs=tx_dicts,
        forecast_days=days
    )
    return forecast

@router.post("/monte-carlo")
def run_monte_carlo_simulation(req: MonteCarloRequest):
    res = simulate_monte_carlo_goal(
        target_amount=req.target_amount,
        current_amount=req.current_amount,
        monthly_contribution=req.monthly_contribution,
        years=req.years,
        expected_annual_return=req.expected_return,
        annual_volatility=req.volatility,
        inflation_rate=0.028,
        is_inflation_adjusted=req.is_inflation_adjusted,
        num_simulations=5000,
        seed=42
    )
    return res

@router.get("/debt-payoff")
def get_debt_payoff_planner(
    extra_payment: float = Query(250.0, ge=0.0),
    db: Session = Depends(get_db)
):
    # Fetch credit and loan accounts
    debt_accounts = db.query(Account).filter(Account.type.in_(["credit", "loan"])).all()
    
    debts = []
    for a in debt_accounts:
        bal = abs(a.balance)
        if bal > 0.01:
            debts.append({
                "name": a.name,
                "balance": bal,
                "apr": a.apr if a.apr and a.apr > 0 else 21.99,
                "minimum_payment": a.minimum_payment if a.minimum_payment else max(35.0, bal * 0.02)
            })

    # If only 1 card exists, add a realistic secondary loan for comprehensive demonstration
    if len(debts) == 1:
        debts.append({
            "name": "Auto Loan (Honda Financial)",
            "balance": 8450.0,
            "apr": 5.99,
            "minimum_payment": 210.0
        })

    payoff = simulate_debt_payoff(debts, extra_monthly_payment=extra_payment)
    return {
        "debts": debts,
        "extra_payment": extra_payment,
        "strategies": payoff
    }

@router.get("/anomalies")
def get_spending_anomalies(db: Session = Depends(get_db)):
    txs = db.query(Transaction).all()
    tx_dicts = [
        {
            "id": t.id,
            "merchant": t.merchant,
            "category": t.category,
            "amount": t.amount,
            "date": t.date
        }
        for t in txs
    ]

    zscore_outliers = detect_category_outliers_zscore(tx_dicts, z_threshold=2.5)
    duplicates = detect_duplicate_charges(tx_dicts, window_hours=48)

    return {
        "zscore_outliers": zscore_outliers,
        "duplicates": duplicates,
        "total_anomalies": len(zscore_outliers) + len(duplicates)
    }

@router.get("/health-score")
def get_health_score(db: Session = Depends(get_db)):
    accounts = db.query(Account).all()
    liquid_cash = sum(a.balance for a in accounts if a.type in ["checking", "savings"])

    # Monthly income baseline (bi-weekly $3,250 * 2 = $6,500)
    monthly_income = 6500.0
    monthly_savings = 1200.0  # From ZBB savings target

    # Monthly debt minimums
    debt_accounts = [a for a in accounts if a.type in ["credit", "loan"]]
    monthly_debt = sum(a.minimum_payment or 45.0 for a in debt_accounts)

    # Essential living expenses: Housing ($1,850) + Utilities ($230) + Groceries ($550) + Debt ($45) = ~$2,675
    monthly_essential = 2675.0

    # Total budget and MTD spent
    budgets = db.query(Budget).all()
    total_budget = sum(b.monthly_limit for b in budgets) if budgets else 3870.0
    
    today = date.today()
    mtd_txs = db.query(Transaction).filter(Transaction.date >= today.replace(day=1), Transaction.amount < 0).all()
    mtd_spent = sum(abs(t.amount) for t in mtd_txs)

    score_data = compute_financial_health_score(
        monthly_income=monthly_income,
        monthly_savings=monthly_savings,
        monthly_debt_payments=monthly_debt,
        liquid_cash=liquid_cash,
        monthly_essential_expenses=monthly_essential,
        total_monthly_budget=total_budget,
        total_monthly_spent=mtd_spent
    )
    return score_data
