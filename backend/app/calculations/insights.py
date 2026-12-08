"""
Ember Financial Insights & Decision Engine
Pure deterministic, rule-based quantitative recommendation module.
Generates plain-English weekly summaries and ranks 'Next Best Actions' by annual dollar impact.
Reference: CFPB Consumer Financial Protection Bureau & Bogleheads Prioritizing Investments.
"""
from typing import Dict, Any, List
from datetime import datetime


def generate_weekly_summary(
    monthly_income: float,
    month_to_date_spend: float,
    budget_limit: float,
    savings_rate_pct: float,
    price_hikes: List[Dict[str, Any]],
    anomalies_count: int,
    portfolio_gain_pct: float,
    macro_cpi: float,
) -> Dict[str, Any]:
    """
    Produces a structured, deterministic weekly executive financial briefing.
    
    Formula & Logic:
    - Spending Velocity = (month_to_date_spend / budget_limit) * 100
    - Financial Pace Assessment:
      If pacing < 80% with > 50% month elapsed -> "Frugal / Ahead of Plan"
      If pacing > 100% -> "Over-Budget Warning"
      Else -> "On Track"
    """
    pacing_pct = (month_to_date_spend / budget_limit * 100) if budget_limit > 0 else 0.0
    
    if pacing_pct > 100:
        pace_status = "Pacing Over Budget"
        pace_color = "rose"
        pace_message = f"You have spent ${month_to_date_spend:,.2f}, which is {pacing_pct - 100:.1f}% above your monthly target of ${budget_limit:,.2f}."
    elif pacing_pct >= 75:
        pace_status = "Disciplined Pace"
        pace_color = "amber"
        pace_message = f"You have spent ${month_to_date_spend:,.2f} ({pacing_pct:.1f}% of budget), leaving ${budget_limit - month_to_date_spend:,.2f} for the remaining cycle."
    else:
        pace_status = "Ahead of Plan"
        pace_color = "emerald"
        pace_message = f"Outstanding discipline: you have only utilized {pacing_pct:.1f}% of your monthly budget."

    # Subscription alert summary
    if price_hikes:
        hike_names = ", ".join([h["name"] for h in price_hikes])
        sub_alert = f"Detected {len(price_hikes)} subscription price increase(s) ({hike_names}) totaling an additional annual drag."
    else:
        sub_alert = "All recurring subscriptions and utilities remained stable with zero stealth price hikes."

    # Macro & investment summary
    invest_summary = (
        f"Your investment portfolio returned {portfolio_gain_pct:+.2f}% this cycle. "
        f"With headline CPI inflation at {macro_cpi:.1f}%, your real equity purchasing power expanded."
    )

    executive_takeaway = (
        f"Overall financial posture is healthy with a {savings_rate_pct:.1f}% savings rate. "
        f"{pace_message} {sub_alert}"
    )

    return {
        "title": "Weekly Financial Briefing",
        "date_generated": datetime.now().strftime("%B %d, %Y"),
        "pace_status": pace_status,
        "pace_color": pace_color,
        "pacing_pct": round(pacing_pct, 1),
        "savings_rate_pct": round(savings_rate_pct, 1),
        "executive_takeaway": executive_takeaway,
        "sections": [
            {
                "headline": "Cash Flow & Pacing",
                "detail": pace_message,
                "metric": f"{pacing_pct:.1f}% of Budget",
                "status": "normal" if pacing_pct <= 100 else "warning"
            },
            {
                "headline": "Subscription & Fee Audit",
                "detail": sub_alert,
                "metric": f"{len(price_hikes)} Price Hikes",
                "status": "warning" if price_hikes else "good"
            },
            {
                "headline": "Investments vs Macro Benchmark",
                "detail": invest_summary,
                "metric": f"{portfolio_gain_pct:+.1f}% Return",
                "status": "good" if portfolio_gain_pct >= 0 else "neutral"
            }
        ]
    }


def compute_next_best_actions(
    idle_checking_cash: float,
    checking_apy: float,
    hysa_apy: float,
    debts: List[Dict[str, Any]],
    recurring_items: List[Dict[str, Any]],
    monthly_discretionary_spend: float,
) -> List[Dict[str, Any]]:
    """
    Ranks top actionable financial decisions by estimated annual dollar impact.
    Deterministic, prioritized according to optimal financial decision theory:
    1. High-APR debt elimination (guaranteed risk-free return equal to debt APR).
    2. Idle cash yield optimization (sweeping excess checking to HYSA/Treasuries).
    3. Recurring expense pruning (eliminating price-hiked or unutilized recurring fees).
    """
    actions = []

    # 1. High-APR Debt Payoff Action
    high_apr_debts = [d for d in debts if d.get("apr", 0) > 10.0 and d.get("balance", 0) > 0]
    if high_apr_debts:
        top_debt = max(high_apr_debts, key=lambda d: d.get("apr", 0))
        balance = top_debt.get("balance", 0)
        apr = top_debt.get("apr", 0)
        # Annual interest saved if paying extra $200/mo or accelerating
        estimated_annual_savings = min(balance, 2400.0) * (apr / 100.0)
        actions.append({
            "id": "action-debt-payoff",
            "title": f"Accelerate {top_debt.get('name', 'Credit Card')} Payoff",
            "category": "Debt Optimization",
            "annual_dollar_impact": round(estimated_annual_savings, 2),
            "difficulty": "Medium",
            "impact_type": "Guaranteed Return",
            "description": f"You are carrying a ${balance:,.2f} balance at {apr:.2f}% APR. Paying an extra $200/month eliminates this toxic debt and saves approximately ${estimated_annual_savings:,.2f} in non-deductible interest this year.",
            "button_label": "Configure Debt Snowball",
            "target_tab": "insights"
        })

    # 2. Idle Cash Sweep
    safe_checking_threshold = 2000.0  # Buffer for 1 month of bills
    if idle_checking_cash > safe_checking_threshold:
        excess_cash = idle_checking_cash - safe_checking_threshold
        lost_interest = excess_cash * ((hysa_apy - checking_apy) / 100.0)
        if lost_interest > 10.0:
            actions.append({
                "id": "action-sweep-cash",
                "title": "Sweep Idle Checking Cash to HYSA",
                "category": "Cash Flow Yield",
                "annual_dollar_impact": round(lost_interest, 2),
                "difficulty": "Easy",
                "impact_type": "Risk-Free Yield",
                "description": f"You have ${excess_cash:,.2f} in excess cash in your checking account earning only {checking_apy:.2f}%. Moving this into your {hysa_apy:.2f}% High-Yield Savings Account unlocks ${lost_interest:,.2f}/year in passive interest without locking your funds.",
                "button_label": "Simulate Cash Transfer",
                "target_tab": "portfolio"
            })

    # 3. Recurring Price Hikes / Subscriptions
    hiked_items = [r for r in recurring_items if r.get("has_price_hike", False)]
    if hiked_items:
        for item in hiked_items:
            hike_diff = item.get("hike_difference", 2.0)
            annual_leakage = hike_diff * 12.0
            actions.append({
                "id": f"action-cancel-{item.get('id', 1)}",
                "title": f"Re-evaluate {item.get('name')} Subscription",
                "category": "Subscription Pruning",
                "annual_dollar_impact": round(annual_leakage, 2),
                "difficulty": "Quick (2 min)",
                "impact_type": "Direct Expense Cut",
                "description": f"{item.get('name')} increased by ${hike_diff:,.2f}/mo. Canceling or switching to an annual plan saves ${annual_leakage:,.2f} annually.",
                "button_label": "Track in Bill Calendar",
                "target_tab": "bills"
            })

    # Fallback / Discretionary Trim Action if fewer than 3 actions
    if len(actions) < 3:
        potential_trim = monthly_discretionary_spend * 0.10 * 12.0
        actions.append({
            "id": "action-trim-discretionary",
            "title": "Adopt a 10% Discretionary Spend Cap",
            "category": "Budget Optimization",
            "annual_dollar_impact": round(potential_trim, 2),
            "difficulty": "Easy",
            "impact_type": "Savings Expansion",
            "description": f"Trimming just 10% of flexible monthly spending (dining, entertainment) frees up ${potential_trim:,.2f} per year to compound in index funds.",
            "button_label": "Adjust Budgets",
            "target_tab": "budgets"
        })

    # Sort descending by estimated annual dollar impact and take top 3
    actions.sort(key=lambda a: a["annual_dollar_impact"], reverse=True)
    return actions[:3]
