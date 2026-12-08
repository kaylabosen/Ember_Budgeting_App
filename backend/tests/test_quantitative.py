import pytest
from datetime import date, timedelta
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

# 1. TVM Tests against known textbook values
def test_tvm_future_value_lump_sum():
    # Textbook value: $10,000 at 5% compounded monthly for 10 years (120 periods)
    # FV = 10000 * (1 + 0.05/12)^120 = $16,470.09
    fv = calculate_future_value(present_value=10000.0, periodic_payment=0.0, annual_rate=0.05, years=10)
    assert abs(fv - 16470.09) < 0.10

def test_tvm_future_value_annuity():
    # Textbook value: $100/month at 6% annual compounded monthly for 5 years (60 periods)
    # FV = 100 * ((1 + 0.005)^60 - 1) / 0.005 = $6,977.00
    fv = calculate_future_value(present_value=0.0, periodic_payment=100.0, annual_rate=0.06, years=5)
    assert abs(fv - 6977.00) < 0.10

def test_tvm_present_value():
    # Inverse of $16,470.09 at 5% over 10 years should be ~$10,000
    pv = calculate_present_value(future_value=16470.09, periodic_payment=0.0, annual_rate=0.05, years=10)
    assert abs(pv - 10000.00) < 0.20

def test_tvm_required_payment():
    # To reach $6,977.00 in 5 years at 6% with $0 initial should require ~$100/mo
    pmt = calculate_required_payment(target_future_value=6977.00, current_present_value=0.0, annual_rate=0.06, years=5)
    assert abs(pmt - 100.00) < 0.20

# 2. Monte Carlo Simulation Sanity Checks
def test_monte_carlo_seeded_reproducibility():
    res1 = simulate_monte_carlo_goal(
        target_amount=50000.0,
        current_amount=10000.0,
        monthly_contribution=600.0,
        years=4.0,
        seed=100
    )
    res2 = simulate_monte_carlo_goal(
        target_amount=50000.0,
        current_amount=10000.0,
        monthly_contribution=600.0,
        years=4.0,
        seed=100
    )
    assert res1["success_probability_pct"] == res2["success_probability_pct"]
    assert res1["p50_final"] == res2["p50_final"]

def test_monte_carlo_distribution_sanity():
    res = simulate_monte_carlo_goal(
        target_amount=100000.0,
        current_amount=20000.0,
        monthly_contribution=1000.0,
        years=5.0,
        expected_annual_return=0.08,
        annual_volatility=0.15,
        num_simulations=5000,
        seed=42
    )
    assert res["simulations_count"] == 5000
    assert 0.0 <= res["success_probability_pct"] <= 100.0

    # Sanity check: percentiles must be strictly monotonic
    assert res["p10_final"] < res["p50_final"] < res["p90_final"]

    # Check fan chart ordering at each point
    for point in res["fan_chart"]:
        if point["month"] > 0:
            assert point["p10_conservative"] <= point["p50_median"] <= point["p90_optimistic"]

# 3. Cash-Flow Forecast Tests
def test_cashflow_forecast_confidence_bands():
    recurring = [
        {"merchant": "Salary Inflow", "expected_amount": 3000.0, "interval_days": 14, "next_date": date.today().isoformat()},
        {"merchant": "Rent", "expected_amount": -1500.0, "interval_days": 30, "next_date": (date.today() + timedelta(days=2)).isoformat()},
    ]
    discretionary = [
        {"merchant": "Groceries", "category": "Groceries", "amount": -60.0, "date": (date.today() - timedelta(days=1)).isoformat(), "is_recurring": False},
        {"merchant": "Coffee", "category": "Dining", "amount": -5.0, "date": (date.today() - timedelta(days=2)).isoformat(), "is_recurring": False},
    ]

    forecast = project_cash_flow_90_days(
        initial_balance=5000.0,
        recurring_items=recurring,
        historical_discretionary_txs=discretionary,
        forecast_days=90
    )

    assert len(forecast["timeline"]) == 91
    # Variance should widen over time (SE_t = sigma * sqrt(t))
    day1 = forecast["timeline"][1]
    day90 = forecast["timeline"][90]
    spread_day1 = day1["p90_optimistic"] - day1["p10_conservative"]
    spread_day90 = day90["p90_optimistic"] - day90["p10_conservative"]
    assert spread_day90 > spread_day1

# 4. Debt Payoff Planner Tests
def test_debt_payoff_avalanche_vs_snowball():
    debts = [
        {"name": "Credit Card High APR", "balance": 4000.0, "apr": 24.99, "minimum_payment": 100.0},
        {"name": "Personal Loan Low APR", "balance": 1500.0, "apr": 7.99, "minimum_payment": 50.0},
    ]

    res = simulate_debt_payoff(debts, extra_monthly_payment=200.0)

    # Avalanche pays least total interest
    assert res["avalanche"]["total_interest"] <= res["snowball"]["total_interest"]
    assert res["avalanche"]["total_interest"] < res["minimum_only"]["total_interest"]
    assert res["interest_saved_avalanche"] > 0
    assert res["avalanche"]["payoff_months"] <= res["minimum_only"]["payoff_months"]

# 5. Anomaly Detection Tests
def test_anomaly_zscore_and_duplicates():
    today = date.today()
    txs = [
        # Normal category spending (mean ~$40, std ~$10)
        {"id": 1, "merchant": "Grocery A", "category": "Food", "amount": -38.0, "date": today - timedelta(days=5)},
        {"id": 2, "merchant": "Grocery B", "category": "Food", "amount": -42.0, "date": today - timedelta(days=6)},
        {"id": 3, "merchant": "Grocery C", "category": "Food", "amount": -45.0, "date": today - timedelta(days=7)},
        {"id": 4, "merchant": "Grocery D", "category": "Food", "amount": -35.0, "date": today - timedelta(days=8)},
        {"id": 5, "merchant": "Grocery E", "category": "Food", "amount": -40.0, "date": today - timedelta(days=9)},
        # Spiked charge (z > 3.0)
        {"id": 6, "merchant": "Fancy Caviar", "category": "Food", "amount": -350.0, "date": today - timedelta(days=2)},
        # Duplicate charges within 24h
        {"id": 7, "merchant": "Lyft Ride", "category": "Transit", "amount": -34.50, "date": today - timedelta(days=3)},
        {"id": 8, "merchant": "Lyft Ride", "category": "Transit", "amount": -34.50, "date": today - timedelta(days=3)},
    ]

    spikes = detect_category_outliers_zscore(txs, z_threshold=2.5)
    assert len(spikes) >= 1
    assert any(s["merchant"] == "Fancy Caviar" for s in spikes)

    dups = detect_duplicate_charges(txs, window_hours=48)
    assert len(dups) >= 1
    assert dups[0]["merchant"] == "Lyft Ride"
    assert dups[0]["amount"] == 34.50

# 6. Financial Health Score Tests
def test_financial_health_score_boundaries():
    score_data = compute_financial_health_score(
        monthly_income=6500.0,
        monthly_savings=1300.0,  # 20% savings rate = 25 pts
        monthly_debt_payments=300.0,  # 4.6% DTI = 25 pts
        liquid_cash=20000.0,  # >6 months essential = 25 pts
        monthly_essential_expenses=2500.0,
        total_monthly_budget=3800.0,
        total_monthly_spent=3500.0  # 100% adherence = 25 pts
    )
    assert score_data["score"] == 100
    assert score_data["tier"] == "Excellent"
    assert score_data["pillars"]["savings_rate"]["score"] == 25
    assert score_data["pillars"]["debt_to_income"]["score"] == 25
    assert score_data["pillars"]["emergency_runway"]["score"] == 25
    assert score_data["pillars"]["budget_adherence"]["score"] == 25
