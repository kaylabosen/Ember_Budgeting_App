"""
Debt Payoff Engine: Avalanche vs Snowball vs Minimum-Only Strategies.

Mathematical Formulation & Rules:
1. Minimum-Only Strategy:
   Pay only the contractual minimum payment on each debt every month.
   Monthly interest charge: I_t = Balance_t * (APR / 12)
   Principal reduction: Delta_Balance = min(Balance_t, Minimum_Payment - I_t)

2. Avalanche Strategy (Mathematically Optimal):
   - Pay minimums on all debts.
   - Channel ALL remaining excess payment to the debt with the HIGHEST APR.
   - When a debt is retired, its payment rolls into the next highest APR debt (Debt Rollover).
   - Minimizes total interest paid and minimizes time to debt freedom.

3. Snowball Strategy (Psychological Momentum):
   - Pay minimums on all debts.
   - Channel ALL remaining excess payment to the debt with the LOWEST BALANCE.
   - When a debt is retired, its payment rolls into the next lowest balance debt.
   - Maximizes quick wins and account closures.

Assumptions:
- Interest accrues monthly based on APR / 12.
- Extra monthly payment budget is kept constant throughout the entire plan.
- No new debt charges are incurred during payoff.

Reference:
Ramsey, D. (2013). The Total Money Makeover. Thomas Nelson. (Snowball Strategy)
Bodie, Z., Kane, A., & Marcus, A. J. (2021). Investments (12th ed.). McGraw-Hill. (Avalanche Interest Minimization)
"""

from typing import List, Dict, Any
from copy import deepcopy

def simulate_debt_payoff(
    debts: List[Dict[str, Any]],
    extra_monthly_payment: float = 200.0,
    max_months: int = 360
) -> Dict[str, Any]:
    """
    Simulates Avalanche, Snowball, and Minimum-Only strategies side-by-side.
    Returns amortization trajectories, total interest paid, interest saved, and payoff dates.
    """
    if not debts:
        return {
            "avalanche": {"total_interest": 0, "months": 0, "timeline": []},
            "snowball": {"total_interest": 0, "months": 0, "timeline": []},
            "minimum_only": {"total_interest": 0, "months": 0, "timeline": []},
            "interest_saved_avalanche": 0,
            "interest_saved_snowball": 0
        }

    # Run simulations for all 3 strategies
    avalanche_res = _run_strategy(debts, extra_monthly_payment, strategy="avalanche", max_months=max_months)
    snowball_res = _run_strategy(debts, extra_monthly_payment, strategy="snowball", max_months=max_months)
    min_only_res = _run_strategy(debts, extra_payment=0.0, strategy="minimum", max_months=max_months)

    interest_saved_av = max(0.0, min_only_res["total_interest"] - avalanche_res["total_interest"])
    interest_saved_sb = max(0.0, min_only_res["total_interest"] - snowball_res["total_interest"])

    # Merge monthly comparison trajectories for charts
    max_len = max(len(avalanche_res["timeline"]), len(snowball_res["timeline"]), min(60, len(min_only_res["timeline"])))
    comparison_timeline = []

    for m in range(max_len):
        av_bal = avalanche_res["timeline"][m]["total_balance"] if m < len(avalanche_res["timeline"]) else 0.0
        sb_bal = snowball_res["timeline"][m]["total_balance"] if m < len(snowball_res["timeline"]) else 0.0
        mo_bal = min_only_res["timeline"][m]["total_balance"] if m < len(min_only_res["timeline"]) else 0.0

        comparison_timeline.append({
            "month": m,
            "label": f"M{m}",
            "avalanche_balance": round(av_bal, 2),
            "snowball_balance": round(sb_bal, 2),
            "minimum_only_balance": round(mo_bal, 2)
        })

    return {
        "avalanche": {
            "total_interest": round(avalanche_res["total_interest"], 2),
            "payoff_months": avalanche_res["months"],
            "interest_saved": round(interest_saved_av, 2),
            "debts_payoff_order": avalanche_res["payoff_order"]
        },
        "snowball": {
            "total_interest": round(snowball_res["total_interest"], 2),
            "payoff_months": snowball_res["months"],
            "interest_saved": round(interest_saved_sb, 2),
            "debts_payoff_order": snowball_res["payoff_order"]
        },
        "minimum_only": {
            "total_interest": round(min_only_res["total_interest"], 2),
            "payoff_months": min_only_res["months"]
        },
        "interest_saved_avalanche": round(interest_saved_av, 2),
        "interest_saved_snowball": round(interest_saved_sb, 2),
        "months_saved_avalanche": max(0, min_only_res["months"] - avalanche_res["months"]),
        "comparison_timeline": comparison_timeline
    }

def _run_strategy(
    initial_debts: List[Dict[str, Any]],
    extra_payment: float,
    strategy: str,
    max_months: int
) -> Dict[str, Any]:
    debts = deepcopy(initial_debts)
    total_interest = 0.0
    months = 0
    payoff_order = []
    timeline = []

    # Calculate initial total minimums
    base_minimums = sum(float(d.get("minimum_payment", 25.0)) for d in debts)
    monthly_budget = base_minimums + extra_payment

    initial_total = sum(float(d["balance"]) for d in debts)
    timeline.append({"month": 0, "total_balance": round(initial_total, 2)})

    while any(d["balance"] > 0.01 for d in debts) and months < max_months:
        months += 1
        available_pool = monthly_budget

        # 1. Accrue monthly interest and pay minimums
        for d in debts:
            if d["balance"] <= 0.01:
                continue
            r = (float(d["apr"]) / 100.0) / 12.0
            interest = d["balance"] * r
            total_interest += interest
            d["balance"] += interest

            # Pay minimum
            min_pmt = min(d["balance"], float(d.get("minimum_payment", 25.0)))
            d["balance"] -= min_pmt
            available_pool -= min_pmt

            if d["balance"] <= 0.01 and d["name"] not in payoff_order:
                payoff_order.append(d["name"])

        # 2. Allocate excess pool according to strategy
        active_debts = [d for d in debts if d["balance"] > 0.01]
        if active_debts and available_pool > 0:
            if strategy == "avalanche":
                # Sort by APR descending
                active_debts.sort(key=lambda x: float(x["apr"]), reverse=True)
            elif strategy == "snowball":
                # Sort by balance ascending
                active_debts.sort(key=lambda x: float(x["balance"]), reverse=False)

            # Apply extra payment to primary target debt
            for target in active_debts:
                if available_pool <= 0:
                    break
                extra_applied = min(target["balance"], available_pool)
                target["balance"] -= extra_applied
                available_pool -= extra_applied
                if target["balance"] <= 0.01 and target["name"] not in payoff_order:
                    payoff_order.append(target["name"])

        current_total = sum(max(0.0, d["balance"]) for d in debts)
        timeline.append({"month": months, "total_balance": round(current_total, 2)})

    return {
        "total_interest": total_interest,
        "months": months,
        "payoff_order": payoff_order,
        "timeline": timeline
    }
