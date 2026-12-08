"""
Monte Carlo Savings & Investment Goal Simulator.
Simulates 5,000 independent portfolio trajectory paths with stochastic returns.

Mathematical Formulation:
Geometric Brownian Motion with Periodic Continuous/Discrete Contributions:
For simulation i in 1..N (N = 5,000):
At each monthly time step t (Delta_t = 1/12):
Periodic log-return draw:
r_{i,t} = (mu - 0.5 * sigma^2) * Delta_t + sigma * sqrt(Delta_t) * Z_{i,t}
where Z_{i,t} ~ Standard Normal N(0, 1)

Balance evolution:
S_{i, t+1} = (S_{i, t} + C) * exp(r_{i,t})
where:
- S_{i, 0} = initial_principal
- C = monthly_contribution
- mu = annual expected return (e.g. 7.0%)
- sigma = annual return volatility / standard deviation (e.g. 15.0%)

Inflation Adjustment (Fisher Real Return Equation):
If inflation_adjusted is True, the expected return is deflated by the CPI inflation rate pi:
r_{real} = (1 + mu) / (1 + pi) - 1 ~ mu - pi
Terminal wealth values are deflated to base-year constant purchasing power.

Percentile Fan Chart Extraction:
At each year step, the 5,000 paths are sorted to extract:
- 10th percentile (bearish / unfavorable market sequence)
- 50th percentile (median outcome)
- 90th percentile (bullish / favorable market sequence)

Probability of Success:
P(Success) = (Count of simulations where Terminal_S >= Target) / N

Reference:
Glasserman, P. (2004). Monte Carlo Methods in Financial Engineering. Springer. Chapter 3.
"""

from typing import Dict, Any, List, Optional
import numpy as np

def simulate_monte_carlo_goal(
    target_amount: float,
    current_amount: float,
    monthly_contribution: float,
    years: float,
    expected_annual_return: float = 0.07,
    annual_volatility: float = 0.15,
    inflation_rate: float = 0.028,  # Default ~2.8% FRED CPI
    is_inflation_adjusted: bool = True,
    num_simulations: int = 5000,
    seed: Optional[int] = 42
) -> Dict[str, Any]:
    """
    Simulates 5,000 Monte Carlo investment trajectories and calculates the empirical
    probability of achieving a target savings goal, returning 10th/50th/90th fan charts.
    """
    if seed is not None:
        np.random.seed(seed)

    num_months = max(1, int(years * 12))
    dt = 1.0 / 12.0

    # Adjust return for inflation if requested
    mu = expected_annual_return
    if is_inflation_adjusted:
        # Exact real return formula: (1 + mu) / (1 + pi) - 1
        mu = ((1.0 + expected_annual_return) / (1.0 + inflation_rate)) - 1.0

    sigma = max(0.01, annual_volatility)

    # Generate standard normal random increments: matrix of (num_simulations, num_months)
    # Drift term
    drift = (mu - 0.5 * (sigma ** 2)) * dt
    diffusion = sigma * np.sqrt(dt)

    random_draws = np.random.normal(0, 1, size=(num_simulations, num_months))
    log_returns = drift + diffusion * random_draws

    # Track paths across all simulations
    paths = np.zeros((num_simulations, num_months + 1), dtype=float)
    paths[:, 0] = float(current_amount)

    for m in range(num_months):
        # Add contribution at start of period, then apply stochastic growth
        balance_with_contrib = paths[:, m] + monthly_contribution
        paths[:, m + 1] = balance_with_contrib * np.exp(log_returns[:, m])

    # Terminal values
    terminal_values = paths[:, -1]
    success_count = np.sum(terminal_values >= target_amount)
    success_probability = round(float(success_count / num_simulations) * 100.0, 1)

    # Extract yearly fan chart percentiles (e.g. Month 0, 12, 24, 36...)
    step_months = 12 if num_months >= 24 else max(1, num_months // 5)
    sampled_indices = list(range(0, num_months + 1, step_months))
    if sampled_indices[-1] != num_months:
        sampled_indices.append(num_months)

    fan_chart: List[Dict[str, Any]] = []
    for idx in sampled_indices:
        month_vals = paths[:, idx]
        p10 = float(np.percentile(month_vals, 10))
        p50 = float(np.percentile(month_vals, 50))
        p90 = float(np.percentile(month_vals, 90))

        year_num = round(idx / 12.0, 1)
        fan_chart.append({
            "month": idx,
            "year": year_num,
            "label": f"Yr {year_num}" if year_num > 0 else "Start",
            "p10_conservative": round(p10, 2),
            "p50_median": round(p50, 2),
            "p90_optimistic": round(p90, 2),
            "target": round(target_amount, 2)
        })

    # Summary statistics of outcomes
    p10_final = float(np.percentile(terminal_values, 10))
    p50_final = float(np.percentile(terminal_values, 50))
    p90_final = float(np.percentile(terminal_values, 90))

    return {
        "target_amount": round(target_amount, 2),
        "current_amount": round(current_amount, 2),
        "monthly_contribution": round(monthly_contribution, 2),
        "years": round(years, 2),
        "simulations_count": num_simulations,
        "is_inflation_adjusted": is_inflation_adjusted,
        "effective_real_return_pct": round(mu * 100.0, 2),
        "success_probability_pct": success_probability,
        "is_on_track": success_probability >= 70.0,
        "p10_final": round(p10_final, 2),
        "p50_final": round(p50_final, 2),
        "p90_final": round(p90_final, 2),
        "fan_chart": fan_chart
    }
