import pytest
from app.integrations.finnhub_client import finnhub_client
from app.integrations.fred_client import fred_client
from app.integrations.fx_client import fx_client

def test_finnhub_quote_fallback_resilience():
    # Finnhub client should return quotes without crashing even with empty key
    quote = finnhub_client.get_quote("VOO")
    assert quote["symbol"] == "VOO"
    assert quote["current_price"] > 0
    assert "change" in quote
    assert "change_pct" in quote

def test_finnhub_market_news():
    news = finnhub_client.get_market_news()
    assert isinstance(news, list)
    assert len(news) > 0
    assert "headline" in news[0]

def test_fred_macro_benchmarks():
    macro = fred_client.get_macro_benchmarks()
    assert "cpi_inflation_pct" in macro
    assert "treasury_10y_yield_pct" in macro
    assert "fed_funds_rate_pct" in macro
    assert macro["cpi_inflation_pct"] > 0
    assert macro["treasury_10y_yield_pct"] > 0

def test_fx_currency_conversion():
    # USD to USD identity
    assert fx_client.convert(100.0, "USD", "USD") == 100.0
    # EUR to USD
    usd_val = fx_client.convert(100.0, "EUR", "USD")
    assert usd_val > 0
    assert abs(usd_val - 108.70) < 5.0

def test_portfolio_endpoint(client):
    res = client.get("/api/portfolio")
    assert res.status_code == 200
    data = res.json()
    assert "net_worth" in data
    assert "total_investments" in data
    assert "weighted_beta" in data
    assert len(data["holdings"]) > 0
    assert len(data["asset_allocation"]) > 0
    assert len(data["net_worth_trend"]) == 6

    # Verify opportunity cost calculation
    opp = data["opportunity_cost"]
    assert "idle_cash" in opp
    assert "lost_interest_annual" in opp
    assert "plain_english_insight" in opp
    assert opp["lost_interest_annual"] >= 0
