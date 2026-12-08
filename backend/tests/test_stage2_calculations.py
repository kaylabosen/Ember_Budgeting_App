import pytest
from datetime import date, timedelta
from app.calculations.recurring import detect_recurring_charges, check_low_balance_warning
from app.calculations.budgets import calculate_effective_budget, compute_zero_based_allocation

def test_detect_recurring_charges_monthly_subscription():
    # Simulate Netflix $22.99 on the 10th of every month for 4 months
    today = date(2026, 11, 15)
    txs = [
        {"merchant": "Netflix Standard 4K", "category": "Subscriptions", "amount": -22.99, "date": date(2026, 7, 10)},
        {"merchant": "Netflix Standard 4K", "category": "Subscriptions", "amount": -22.99, "date": date(2026, 8, 10)},
        {"merchant": "Netflix Standard 4K", "category": "Subscriptions", "amount": -22.99, "date": date(2026, 9, 10)},
        {"merchant": "Netflix Standard 4K", "category": "Subscriptions", "amount": -22.99, "date": date(2026, 10, 10)},
    ]

    detected = detect_recurring_charges(txs)
    assert len(detected) == 1
    netflix = detected[0]
    assert "Netflix" in netflix["merchant"]
    assert netflix["expected_amount"] == 22.99
    assert netflix["cadence"] == "monthly"
    assert netflix["confidence"] >= 0.85
    assert netflix["price_hike_detected"] is False

def test_detect_recurring_charges_price_hike():
    # Simulate Spotify hiked from $14.99 to $16.99
    txs = [
        {"merchant": "Spotify Premium Family", "category": "Subscriptions", "amount": -14.99, "date": date(2026, 8, 18)},
        {"merchant": "Spotify Premium Family", "category": "Subscriptions", "amount": -14.99, "date": date(2026, 9, 18)},
        {"merchant": "Spotify Premium Family", "category": "Subscriptions", "amount": -16.99, "date": date(2026, 10, 18)},
    ]

    detected = detect_recurring_charges(txs)
    assert len(detected) == 1
    spotify = detected[0]
    assert spotify["price_hike_detected"] is True
    assert spotify["price_hike_amount"] == 2.00
    assert spotify["expected_amount"] == 16.99

def test_low_balance_warning_predicts_overdraft():
    # Checking balance = $500. Rent = $1,850 due in 3 days. Paycheck due in 7 days.
    today = date.today()
    bills = [
        {"merchant": "Highland Park Rent", "expected_amount": -1850.00, "next_date": (today + timedelta(days=3)).isoformat()}
    ]
    warning = check_low_balance_warning(
        current_balance=500.00,
        upcoming_bills=bills,
        next_paycheck_date=today + timedelta(days=7),
        safety_buffer=200.00
    )

    assert warning["overdraft_risk"] is True
    assert warning["is_negative"] is True
    assert warning["min_projected_balance"] == -1350.00
    assert warning["recommended_transfer"] == 1550.00  # 200 - (-1350)
    assert warning["triggering_bill"] == "Highland Park Rent"

def test_rollover_budget_calculation():
    # Base $500, Rollover unspent +$50, spent $300
    eff = calculate_effective_budget(
        base_limit=500.0,
        rollover_enabled=True,
        rollover_balance=50.0,
        current_spent=300.0
    )
    assert eff["effective_limit"] == 550.0
    assert eff["remaining"] == 250.0
    assert eff["is_over_budget"] is False

    # Rollover deficit penalty: Base $300, overspent last month -$60
    eff_deficit = calculate_effective_budget(
        base_limit=300.0,
        rollover_enabled=True,
        rollover_balance=-60.0,
        current_spent=200.0
    )
    assert eff_deficit["effective_limit"] == 240.0
    assert eff_deficit["remaining"] == 40.0

def test_zero_based_budget_allocation():
    # Monthly Income $6,500. Categories sum to $4,900, Savings $1,200, Debt $400. Sum = $6,500
    cats = [
        {"category": "Housing", "amount": 1850.0},
        {"category": "Groceries", "amount": 550.0},
        {"category": "Dining", "amount": 380.0},
        {"category": "Utilities", "amount": 230.0},
        {"category": "Subscriptions", "amount": 260.0},
        {"category": "Transportation", "amount": 250.0},
        {"category": "Shopping", "amount": 250.0},
        {"category": "Health", "amount": 100.0},
        {"category": "Miscellaneous", "amount": 1030.0},
    ]
    res = compute_zero_based_allocation(
        monthly_income=6500.0,
        category_allocations=cats,
        savings_allocation=1200.0,
        debt_allocation=400.0
    )

    assert res["is_balanced"] is True
    assert res["unallocated_dollars"] == 0.0
    assert res["total_assigned"] == 6500.0
