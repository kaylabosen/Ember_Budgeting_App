import pytest

def test_health_check(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "healthy"
    assert data["sample_data"] is True

def test_dashboard_summary(client):
    res = client.get("/api/dashboard")
    assert res.status_code == 200
    data = res.json()
    assert "total_balance" in data
    assert "safe_to_spend_today" in data
    assert data["safe_to_spend_today"] > 0
    assert len(data["accounts"]) == 3
    assert len(data["upcoming_bills"]) > 0
    assert len(data["recent_transactions"]) > 0

def test_spending_analytics(client):
    res = client.get("/api/spending/analytics")
    assert res.status_code == 200
    data = res.json()
    assert "this_month_total" in data
    assert "category_breakdown" in data
    assert len(data["category_breakdown"]) > 0
    assert len(data["daily_chart"]) > 0
    assert len(data["merchant_drilldown"]) > 0

def test_transactions_list_and_filter(client):
    res = client.get("/api/transactions?limit=20")
    assert res.status_code == 200
    data = res.json()
    assert data["total"] > 20
    assert len(data["items"]) == 20

    # Test category filter
    res_cat = client.get("/api/transactions?category=Housing")
    assert res_cat.status_code == 200
    items = res_cat.json()["items"]
    assert all(i["category"] == "Housing" for i in items)

def test_recategorize_transaction(client):
    res = client.get("/api/transactions?limit=1")
    tx_id = res.json()["items"][0]["id"]

    recat_res = client.post(
        f"/api/transactions/{tx_id}/recategorize",
        json={"category": "Education", "apply_to_all_matching_merchants": False}
    )
    assert recat_res.status_code == 200
    assert recat_res.json()["success"] is True
    assert recat_res.json()["new_category"] == "Education"

def test_split_transaction(client):
    res = client.get("/api/transactions?limit=1")
    tx = res.json()["items"][0]
    tx_id = tx["id"]
    amt = tx["amount"]

    half1 = round(amt / 2, 2)
    half2 = round(amt - half1, 2)

    split_res = client.post(
        f"/api/transactions/{tx_id}/split",
        json={"splits": [
            {"category": "Groceries", "amount": half1},
            {"category": "Shopping", "amount": half2}
        ]}
    )
    assert split_res.status_code == 200
    assert split_res.json()["success"] is True
