import pytest
from app.database import models
from app.integrations.synthetic_generator import seed_database

def test_synthetic_data_generation(db_session):
    result = seed_database(db_session, months_back=6)
    
    assert result["status"] == "seeded"
    assert result["accounts_count"] == 3
    assert result["transactions_count"] > 100
    assert result["recurring_count"] >= 8
    assert result["budgets_count"] >= 5

    # Verify accounts
    accounts = db_session.query(models.Account).all()
    assert len(accounts) == 3
    acct_types = {a.type for a in accounts}
    assert "checking" in acct_types
    assert "savings" in acct_types
    assert "credit" in acct_types

    # Verify anomalies are planted
    anomalies = db_session.query(models.Transaction).filter(models.Transaction.is_anomaly == True).all()
    assert len(anomalies) >= 2
    # Verify duplicate anomaly
    dup_reasons = [a.anomaly_reason for a in anomalies if "Duplicate charge" in (a.anomaly_reason or "")]
    assert len(dup_reasons) == 2

    # Verify recurring items
    recurring = db_session.query(models.RecurringItem).all()
    merchants = {r.merchant for r in recurring}
    assert "Acme Tech Direct Dep" in merchants
    assert "Highland Park Properties (Rent)" in merchants

    # Verify price hike detected on Spotify
    spotify = db_session.query(models.RecurringItem).filter(models.RecurringItem.merchant == "Spotify Premium Family").first()
    assert spotify is not None
    assert spotify.price_hike_detected is True
