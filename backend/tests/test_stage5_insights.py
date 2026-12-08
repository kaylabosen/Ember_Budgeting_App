import pytest
from app.calculations.insights import generate_weekly_summary, compute_next_best_actions
from app.calculations.what_if import simulate_what_if_scenario


def test_deterministic_weekly_summary_pacing():
    summary_over = generate_weekly_summary(
        monthly_income=6000.0,
        month_to_date_spend=3500.0,
        budget_limit=3000.0,
        savings_rate_pct=15.0,
        price_hikes=[{"name": "Spotify", "amount": 14.99, "hike_difference": 2.0}],
        anomalies_count=1,
        portfolio_gain_pct=2.5,
        macro_cpi=2.8,
    )
    assert summary_over["pace_status"] == "Pacing Over Budget"
    assert summary_over["pacing_pct"] == 116.7
    assert len(summary_over["sections"]) == 3

    summary_under = generate_weekly_summary(
        monthly_income=6000.0,
        month_to_date_spend=1200.0,
        budget_limit=3000.0,
        savings_rate_pct=25.0,
        price_hikes=[],
        anomalies_count=0,
        portfolio_gain_pct=1.2,
        macro_cpi=2.8,
    )
    assert summary_under["pace_status"] == "Ahead of Plan"
    assert summary_under["pacing_pct"] == 40.0


def test_next_best_actions_prioritization():
    debts = [{"name": "Sapphire Reserve", "balance": 1284.75, "apr": 21.99}]
    recurring = [{"id": 1, "name": "Spotify", "has_price_hike": True, "hike_difference": 2.0}]

    actions = compute_next_best_actions(
        idle_checking_cash=4500.0,
        checking_apy=0.05,
        hysa_apy=4.75,
        debts=debts,
        recurring_items=recurring,
        monthly_discretionary_spend=1200.0
    )

    assert len(actions) == 3
    # Check that actions are sorted by annual dollar impact descending
    assert actions[0]["annual_dollar_impact"] >= actions[1]["annual_dollar_impact"]
    assert actions[1]["annual_dollar_impact"] >= actions[2]["annual_dollar_impact"]

    # Verify high APR debt action is present
    debt_action = next((a for a in actions if a["id"] == "action-debt-payoff"), None)
    assert debt_action is not None
    assert debt_action["annual_dollar_impact"] > 100.0


def test_what_if_scenario_simulation():
    res = simulate_what_if_scenario(
        current_monthly_savings=1000.0,
        current_cash_balance=15000.0,
        category_cuts={"Dining Out": 150.0, "Entertainment": 50.0},
        canceled_subscriptions_total=30.0,
        goal_target=35000.0,
        goal_horizon_months=36,
        annual_return=0.07,
        volatility=0.12
    )

    assert res["monthly_savings_boost"] == 230.0
    assert res["annual_cash_saved"] == 2760.0
    assert res["one_year_invested_future_value"] > 2760.0  # With compound returns
    assert res["five_year_invested_future_value"] > 15000.0
    # Increased contribution should increase goal probability
    assert res["simulated_goal_probability"] >= res["baseline_goal_probability"]
    assert "plain_english_impact" in res


def test_insights_api_endpoints(client):
    res = client.get("/api/insights/summary")
    assert res.status_code == 200
    data = res.json()
    assert "weekly_briefing" in data
    assert "next_best_actions" in data
    assert len(data["next_best_actions"]) <= 3

    what_if_payload = {
        "category_cuts": {"Dining & Food": 100.0},
        "canceled_subscriptions_total": 15.0,
        "goal_target": 35000.0,
        "goal_horizon_months": 36
    }
    what_if_res = client.post("/api/insights/what-if", json=what_if_payload)
    assert what_if_res.status_code == 200
    sim_data = what_if_res.json()
    assert sim_data["monthly_savings_boost"] == 115.0
    assert sim_data["annual_cash_saved"] == 1380.0


def test_csv_export_endpoint(client):
    res = client.get("/api/export/csv")
    assert res.status_code == 200
    assert res.headers["content-type"].startswith("text/csv")
    assert "attachment; filename=ember_transactions.csv" in res.headers["content-disposition"]
    content = res.text
    assert "Merchant" in content
    assert "Amount" in content
