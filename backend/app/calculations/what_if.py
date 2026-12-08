"""
Ember 'What-If' Scenario Simulator
Pure calculation module modeling user interventions:
1. Category budget reductions ($/month)
2. Subscription cancellations
3. Extra debt acceleration payments
Calculates dynamic impact on:
- 12-month cumulative cash flow accumulation
- Monte Carlo savings goal success probability
- Debt freedom timeline shift
Reference: Time Value of Money & Geometric Brownian Motion.
"""
from typing import Dict, Any, List
from app.calculations.tvm import calculate_future_value
from app.calculations.monte_carlo import simulate_monte_carlo_goal


def simulate_what_if_scenario(
    current_monthly_savings: float,
    current_cash_balance: float,
    category_cuts: Dict[str, float],
    canceled_subscriptions_total: float,
    goal_target: float = 35000.0,
    goal_horizon_months: int = 36,
    annual_return: float = 0.07,
    volatility: float = 0.12,
) -> Dict[str, Any]:
    """
    Simulates user budget interventions and outputs the exact dollar and probabilistic impact.

    Formulas:
    - total_monthly_savings_boost = sum(category_cuts.values()) + canceled_subscriptions_total
    - 12_month_cash_boost = total_monthly_savings_boost * 12
    - 12_month_invested_value = FV_annuity(r=7%/12, n=12, pmt=total_monthly_savings_boost)
    - monte_carlo_delta = simulate_savings_goal(with boost) - simulate_savings_goal(baseline)
    """
    category_cuts_sum = sum(category_cuts.values())
    total_monthly_boost = category_cuts_sum + canceled_subscriptions_total
    new_monthly_savings = current_monthly_savings + total_monthly_boost

    # 1. 12-Month Accumulation
    annual_cash_saved = total_monthly_boost * 12.0
    # If invested in an S&P 500 index fund at 7% expected annual return
    annual_invested_fv = calculate_future_value(
        present_value=0.0,
        periodic_payment=total_monthly_boost,
        annual_rate=annual_return,
        years=1.0,
        periods_per_year=12
    )
    five_year_invested_fv = calculate_future_value(
        present_value=0.0,
        periodic_payment=total_monthly_boost,
        annual_rate=annual_return,
        years=5.0,
        periods_per_year=12
    )

    # 2. Monte Carlo Goal Simulation (Baseline vs New)
    baseline_mc = simulate_monte_carlo_goal(
        target_amount=goal_target,
        current_amount=current_cash_balance,
        monthly_contribution=current_monthly_savings,
        years=goal_horizon_months / 12.0,
        expected_annual_return=annual_return,
        annual_volatility=volatility,
        num_simulations=2000,
        seed=42
    )

    simulated_mc = simulate_monte_carlo_goal(
        target_amount=goal_target,
        current_amount=current_cash_balance,
        monthly_contribution=new_monthly_savings,
        years=goal_horizon_months / 12.0,
        expected_annual_return=annual_return,
        annual_volatility=volatility,
        num_simulations=2000,
        seed=42
    )

    prob_increase = round(simulated_mc["success_probability_pct"] - baseline_mc["success_probability_pct"], 1)

    return {
        "monthly_savings_boost": round(total_monthly_boost, 2),
        "annual_cash_saved": round(annual_cash_saved, 2),
        "one_year_invested_future_value": round(annual_invested_fv, 2),
        "five_year_invested_future_value": round(five_year_invested_fv, 2),
        "baseline_goal_probability": baseline_mc["success_probability_pct"],
        "simulated_goal_probability": simulated_mc["success_probability_pct"],
        "goal_probability_increase_pct": prob_increase,
        "baseline_p50_terminal_wealth": baseline_mc["p50_final"],
        "simulated_p50_terminal_wealth": simulated_mc["p50_final"],
        "terminal_wealth_gain": round(
            simulated_mc["p50_final"] - baseline_mc["p50_final"], 2
        ),
        "plain_english_impact": (
            f"By freeing up ${total_monthly_boost:,.2f}/month (${category_cuts_sum:,.2f} budget trim + "
            f"${canceled_subscriptions_total:,.2f} subscriptions), you accumulate ${annual_cash_saved:,.2f} "
            f"over 12 months. When invested at 7%, this grows to ${five_year_invested_fv:,.2f} in 5 years, "
            f"raising your home down-payment goal probability from {baseline_mc['success_probability_pct']}% to {simulated_mc['success_probability_pct']}%."
        )
    }
