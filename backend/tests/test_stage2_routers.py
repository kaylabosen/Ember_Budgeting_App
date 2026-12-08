import pytest

def test_budgets_endpoint(client):
    res = client.get("/api/budgets")
    assert res.status_code == 200
    data = res.json()
    assert "total_budgeted" in data
    assert "total_spent" in data
    assert "items" in data
    assert len(data["items"]) >= 5
    assert "zero_based" in data

def test_update_budget_limit(client):
    res = client.get("/api/budgets")
    first_b = res.json()["items"][0]
    b_id = first_b["id"]

    put_res = client.put(
        f"/api/budgets/{b_id}",
        json={"monthly_limit": 999.0, "is_rollover_enabled": True}
    )
    assert put_res.status_code == 200
    assert put_res.json()["success"] is True

def test_bills_endpoint(client):
    res = client.get("/api/bills")
    assert res.status_code == 200
    data = res.json()
    assert "monthly_total" in data
    assert "annual_total" in data
    assert data["monthly_total"] > 0
    assert data["annual_total"] > data["monthly_total"]
    assert "low_balance_alert" in data
    assert "calendar_by_day" in data

def test_bills_status_update(client):
    res = client.get("/api/bills")
    b_id = res.json()["items"][0]["id"]

    put_res = client.put(
        f"/api/bills/{b_id}/status",
        json={"status": "paused"}
    )
    assert put_res.status_code == 200
    assert put_res.json()["success"] is True

def test_csv_import_endpoint(client):
    dash = client.get("/api/dashboard").json()
    chk_id = dash["accounts"][0]["id"]

    sample_csv = """Date,Merchant,Amount,Category
2026-11-10,Whole Foods Market,-45.50,Groceries
2026-11-12,Blue Bottle Coffee,-7.25,Dining
2026-11-14,Uber Trip,-22.00,Transportation"""

    res = client.post(
        "/api/import/csv",
        json={
            "account_id": chk_id,
            "date_col": "Date",
            "merchant_col": "Merchant",
            "amount_col": "Amount",
            "category_col": "Category",
            "csv_text": sample_csv
        }
    )
    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True
    assert data["imported_count"] == 3

def test_plaid_sandbox_endpoint(client):
    res = client.get("/api/import/plaid/sandbox")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "connected"
    assert len(data["accounts"]) == 3
