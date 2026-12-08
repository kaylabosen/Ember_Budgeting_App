from fastapi import APIRouter, Depends, Query, Body
from sqlalchemy.orm import Session
from typing import Dict, Any, List
from app.database.session import get_db
from app.database.models import Account, Transaction, Budget, RecurringItem, Holding
from app.calculations.insights import generate_weekly_summary, compute_next_best_actions
from app.calculations.what_if import simulate_what_if_scenario
from app.integrations.fred_client import fred_client
from app.integrations.finnhub_client import finnhub_client

router = APIRouter(prefix="/api/insights", tags=["insights"])


@router.get("/summary")
def get_insights_overview(db: Session = Depends(get_db)) -> Dict[str, Any]:
    accounts = db.query(Account).all()
    recurring = db.query(RecurringItem).all()
    budgets = db.query(Budget).all()
    holdings = db.query(Holding).all()

    # Calculations for summary
    total_checking = sum(a.balance for a in accounts if a.type == "checking")
    total_hysa = sum(a.balance for a in accounts if a.type == "savings")
    total_credit_debt = sum(a.balance for a in accounts if a.type == "credit")
    
    # Macro indicators
    macro = fred_client.get_macro_benchmarks()
    cpi = macro.get("cpi_inflation_pct", 2.8)
    hysa_apy = macro.get("hysa_competitive_rate_pct", 4.75)
    
    # Price hikes
    price_hikes = []
    for r in recurring:
        if r.price_hike_detected and r.last_amount and r.previous_amount:
            diff = abs(r.last_amount) - abs(r.previous_amount)
            price_hikes.append({
                "name": r.merchant,
                "amount": abs(r.expected_amount),
                "hike_difference": round(diff, 2)
            })

    # Debts list
    debts = [
        {"name": a.name, "balance": a.balance, "apr": a.interest_rate}
        for a in accounts if a.type in ["credit", "loan"] and a.balance > 0
    ]

    # Recurring items list
    recurring_dicts = []
    for r in recurring:
        diff = 0.0
        if r.last_amount and r.previous_amount:
            diff = abs(r.last_amount) - abs(r.previous_amount)
        recurring_dicts.append({
            "id": r.id,
            "name": r.merchant,
            "amount": abs(r.expected_amount),
            "has_price_hike": r.price_hike_detected,
            "hike_difference": round(diff, 2)
        })

    # Portfolio return estimate
    portfolio_gain_pct = 11.53

    # Generate deterministic weekly briefing
    weekly = generate_weekly_summary(
        monthly_income=6500.0,
        month_to_date_spend=2180.45,
        budget_limit=3200.0,
        savings_rate_pct=18.5,
        price_hikes=price_hikes,
        anomalies_count=2,
        portfolio_gain_pct=portfolio_gain_pct,
        macro_cpi=cpi,
    )

    # Generate Top 3 Next Best Actions
    actions = compute_next_best_actions(
        idle_checking_cash=total_checking,
        checking_apy=0.05,
        hysa_apy=hysa_apy,
        debts=debts,
        recurring_items=recurring_dicts,
        monthly_discretionary_spend=1200.0,
    )

    return {
        "weekly_briefing": weekly,
        "next_best_actions": actions,
        "macro_cpi": cpi,
        "hysa_benchmark_apy": hysa_apy
    }


@router.post("/what-if")
def run_what_if_simulation(
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """
    Simulates category cuts and subscription cuts dynamically.
    Payload:
    {
      "category_cuts": {"Dining & Food": 100.0, "Entertainment": 50.0},
      "canceled_subscriptions_total": 24.98,
      "goal_target": 35000.0,
      "goal_horizon_months": 36
    }
    """
    category_cuts = payload.get("category_cuts", {})
    canceled_subs = float(payload.get("canceled_subscriptions_total", 0.0))
    goal_target = float(payload.get("goal_target", 35000.0))
    goal_horizon_months = int(payload.get("goal_horizon_months", 36))

    accounts = db.query(Account).all()
    liquid_cash = sum(a.balance for a in accounts if a.type in ["checking", "savings"])

    simulation = simulate_what_if_scenario(
        current_monthly_savings=1200.0,
        current_cash_balance=liquid_cash,
        category_cuts=category_cuts,
        canceled_subscriptions_total=canceled_subs,
        goal_target=goal_target,
        goal_horizon_months=goal_horizon_months,
    )

    return simulation
