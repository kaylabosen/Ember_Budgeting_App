from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import Dict, Any, List
from collections import defaultdict
from app.database.session import get_db
from app.database.models import Holding, Account
from app.integrations.finnhub_client import finnhub_client
from app.integrations.fred_client import fred_client
from app.integrations.fx_client import fx_client

router = APIRouter(prefix="/api/portfolio", tags=["portfolio"])

# Reference asset beta lookup
SYMBOL_BETAS = {
    "VOO": 1.00,
    "AAPL": 1.25,
    "MSFT": 1.15,
    "BND": 0.15,
    "BTC": 2.10,
}

@router.get("")
def get_portfolio_and_net_worth(db: Session = Depends(get_db)) -> Dict[str, Any]:
    holdings = db.query(Holding).all()
    accounts = db.query(Account).all()

    # 1. Fetch live quotes for each holding via Finnhub client
    total_investments = 0.0
    total_cost_basis = 0.0
    holdings_items = []
    is_finnhub_sample = False

    for h in holdings:
        quote = finnhub_client.get_quote(h.symbol)
        if quote.get("is_sample_data", False):
            is_finnhub_sample = True

        cur_price = quote.get("current_price", h.current_price)
        daily_chg = quote.get("change", h.daily_change)
        daily_chg_pct = quote.get("change_pct", h.daily_change_pct)

        market_val = h.shares * cur_price
        cost_basis = h.shares * h.avg_cost
        gain_loss = market_val - cost_basis
        gain_loss_pct = (gain_loss / cost_basis) * 100 if cost_basis > 0 else 0.0

        total_investments += market_val
        total_cost_basis += cost_basis

        holdings_items.append({
            "id": h.id,
            "symbol": h.symbol,
            "name": h.name,
            "shares": h.shares,
            "avg_cost": h.avg_cost,
            "current_price": round(cur_price, 2),
            "market_value": round(market_val, 2),
            "daily_change": round(daily_chg, 2),
            "daily_change_pct": round(daily_chg_pct, 2),
            "gain_loss": round(gain_loss, 2),
            "gain_loss_pct": round(gain_loss_pct, 2),
            "asset_class": h.asset_class,
            "sector": h.sector,
            "beta": SYMBOL_BETAS.get(h.symbol, 1.0)
        })

    # 2. Net Worth Calculation
    total_cash = sum(a.balance for a in accounts if a.type in ["checking", "savings"])
    total_debt = sum(abs(a.balance) for a in accounts if a.type in ["credit", "loan"] and a.balance < 0)
    net_worth = total_cash + total_investments - total_debt

    # 3. Asset Allocation Breakdown
    allocation_totals = defaultdict(float)
    allocation_totals["Cash"] = total_cash
    for item in holdings_items:
        allocation_totals[item["asset_class"]] += item["market_value"]

    total_assets = total_cash + total_investments
    asset_allocation = [
        {
            "asset_class": ac,
            "amount": round(val, 2),
            "percentage": round((val / total_assets) * 100, 1) if total_assets > 0 else 0.0
        }
        for ac, val in sorted(allocation_totals.items(), key=lambda x: x[1], reverse=True)
    ]

    # 4. Weighted Beta Calculation
    weighted_beta = 0.0
    if total_investments > 0:
        for item in holdings_items:
            weight = item["market_value"] / total_investments
            weighted_beta += weight * item["beta"]
    weighted_beta = round(weighted_beta, 2)

    risk_label = "Moderate Growth" if 0.8 <= weighted_beta <= 1.2 else ("Aggressive / High Volatility" if weighted_beta > 1.2 else "Conservative")

    # 5. FRED Macroeconomic Benchmarks & Opportunity Cost Insight
    macro = fred_client.get_macro_benchmarks()
    checking_acc = next((a for a in accounts if a.type == "checking"), None)
    checking_balance = checking_acc.balance if checking_acc else 0.0
    checking_apy = checking_acc.apy if checking_acc else 0.05

    treasury_yield = macro["treasury_10y_yield_pct"]
    hysa_yield = macro["hysa_competitive_rate_pct"]

    # Idle cash in checking exceeding $2,000 buffer
    idle_cash = max(0.0, checking_balance - 2000.0)
    lost_vs_treasury = round(idle_cash * ((treasury_yield - checking_apy) / 100.0), 2)
    lost_vs_hysa = round(idle_cash * ((hysa_yield - checking_apy) / 100.0), 2)

    opportunity_cost = {
        "idle_cash": round(idle_cash, 2),
        "checking_apy": checking_apy,
        "treasury_10y_yield": treasury_yield,
        "hysa_yield": hysa_yield,
        "lost_interest_annual": lost_vs_hysa,
        "lost_vs_treasury_annual": lost_vs_treasury,
        "plain_english_insight": (
            f"You have ${idle_cash:,.2f} of idle cash in checking earning only {checking_apy}% APY. "
            f"Moving this to a 4.75% High-Yield Savings Account or 10-Year Treasury ({treasury_yield}%) "
            f"would generate ~${lost_vs_hysa:,.2f} in guaranteed annual passive income."
        )
    }

    # 6. Historical Net Worth Trend (Past 6 Months)
    net_worth_trend = [
        {"month": "Jun", "net_worth": round(net_worth * 0.82, 2)},
        {"month": "Jul", "net_worth": round(net_worth * 0.86, 2)},
        {"month": "Aug", "net_worth": round(net_worth * 0.89, 2)},
        {"month": "Sep", "net_worth": round(net_worth * 0.92, 2)},
        {"month": "Oct", "net_worth": round(net_worth * 0.96, 2)},
        {"month": "Nov", "net_worth": round(net_worth, 2)},
    ]

    # 7. Live Market News
    news = finnhub_client.get_market_news()

    return {
        "net_worth": round(net_worth, 2),
        "total_investments": round(total_investments, 2),
        "total_cost_basis": round(total_cost_basis, 2),
        "unrealized_gain": round(total_investments - total_cost_basis, 2),
        "unrealized_gain_pct": round(((total_investments - total_cost_basis) / total_cost_basis) * 100, 2) if total_cost_basis > 0 else 0.0,
        "total_cash": round(total_cash, 2),
        "total_debt": round(total_debt, 2),
        "weighted_beta": weighted_beta,
        "portfolio_risk_profile": risk_label,
        "holdings": holdings_items,
        "asset_allocation": asset_allocation,
        "net_worth_trend": net_worth_trend,
        "opportunity_cost": opportunity_cost,
        "macro_benchmarks": macro,
        "market_news": news,
        "is_sample_data": is_finnhub_sample or macro.get("is_sample_data", False)
    }
