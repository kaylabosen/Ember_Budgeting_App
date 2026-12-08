import random
from datetime import date, datetime, timedelta
from typing import List, Dict, Any
from sqlalchemy.orm import Session
from app.database.models import Account, Transaction, RecurringItem, Budget, Holding, FinancialGoal

# Seed for reproducible realistic data
RANDOM_SEED = 42

def seed_database(db: Session, months_back: int = 6) -> Dict[str, Any]:
    """
    Populates database with realistic 6-month financial history for 3 accounts,
    including paychecks, recurring bills, subscriptions, price hikes, and planted anomalies.
    """
    random.seed(RANDOM_SEED)

    # Clean existing data
    db.query(Transaction).delete()
    db.query(RecurringItem).delete()
    db.query(Account).delete()
    db.query(Budget).delete()
    db.query(Holding).delete()
    db.query(FinancialGoal).delete()
    db.commit()

    # 1. Accounts
    checking = Account(
        name="Primary Checking",
        type="checking",
        balance=4826.50,
        available_balance=4826.50,
        currency="USD",
        masked_number="•••• 8492",
        institution="Chase",
        apy=0.05,
        apr=0.0
    )
    hysa = Account(
        name="High-Yield Savings",
        type="savings",
        balance=18450.00,
        available_balance=18450.00,
        currency="USD",
        masked_number="•••• 3109",
        institution="Marcus by Goldman Sachs",
        apy=4.75,
        apr=0.0
    )
    credit_card = Account(
        name="Sapphire Reserve Card",
        type="credit",
        balance=-1284.75,
        available_balance=10715.25,
        currency="USD",
        masked_number="•••• 9941",
        institution="Chase",
        apy=0.0,
        apr=21.99,
        credit_limit=12000.0,
        minimum_payment=45.0
    )

    db.add_all([checking, hysa, credit_card])
    db.commit()

    # 2. Recurring Items
    today = date.today()
    recurring_defs = [
        {"merchant": "Acme Tech Direct Dep", "category": "Income", "amount": 3250.00, "interval": 14, "auto_pay": True},
        {"merchant": "Highland Park Properties (Rent)", "category": "Housing", "amount": -1850.00, "interval": 30, "auto_pay": True},
        {"merchant": "Con Edison Utilities", "category": "Utilities", "amount": -118.40, "interval": 30, "auto_pay": True},
        {"merchant": "Verizon Wireless", "category": "Utilities", "amount": -85.00, "interval": 30, "auto_pay": True},
        {"merchant": "Geico Auto Insurance", "category": "Insurance", "amount": -135.00, "interval": 30, "auto_pay": True},
        {"merchant": "Equinox Fitness Club", "category": "Subscriptions", "amount": -185.00, "interval": 30, "auto_pay": True},
        {"merchant": "Netflix Standard 4K", "category": "Subscriptions", "amount": -22.99, "interval": 30, "auto_pay": True},
        {"merchant": "Spotify Premium Family", "category": "Subscriptions", "amount": -16.99, "interval": 30, "auto_pay": True, "price_hike": True, "prev_amount": -14.99},
        {"merchant": "Google One Storage", "category": "Subscriptions", "amount": -2.99, "interval": 30, "auto_pay": True},
        {"merchant": "The New York Times", "category": "Subscriptions", "amount": -4.00, "interval": 30, "auto_pay": True},
    ]

    recurring_models = []
    for r in recurring_defs:
        rec = RecurringItem(
            merchant=r["merchant"],
            category=r["category"],
            expected_amount=r["amount"],
            interval_days=r["interval"],
            next_date=today + timedelta(days=random.randint(2, 25)),
            confidence=0.98 if r["amount"] > 0 else 0.95,
            status="active",
            last_amount=r["amount"],
            previous_amount=r.get("prev_amount", r["amount"]),
            price_hike_detected=r.get("price_hike", False),
            auto_pay=r.get("auto_pay", True)
        )
        db.add(rec)
        recurring_models.append(rec)
    db.commit()

    # Map recurring items by merchant
    rec_by_merchant = {r.merchant: r for r in recurring_models}

    # 3. Generate Transactions for past N months
    start_date = today - timedelta(days=months_back * 30)
    cur_date = start_date

    discretionary_merchants = [
        ("Trader Joe's", "Groceries", -85.0, 30.0, credit_card.id),
        ("Whole Foods Market", "Groceries", -110.0, 40.0, credit_card.id),
        ("Blue Bottle Coffee", "Dining", -6.75, 2.0, credit_card.id),
        ("Sweetgreen", "Dining", -18.50, 4.0, credit_card.id),
        ("Chipotle Mexican Grill", "Dining", -15.20, 3.5, credit_card.id),
        ("Uber *Trip", "Transportation", -24.50, 12.0, credit_card.id),
        ("MTA Subway Fare", "Transportation", -2.90, 0.0, credit_card.id),
        ("Shell Oil Gas Station", "Transportation", -48.0, 8.0, credit_card.id),
        ("Amazon.com", "Shopping", -64.0, 35.0, credit_card.id),
        ("Target Stores", "Shopping", -52.0, 25.0, credit_card.id),
        ("CVS Pharmacy", "Health & Wellness", -28.0, 15.0, credit_card.id),
    ]

    transactions: List[Transaction] = []
    salary_day_counter = 0

    while cur_date <= today:
        # Bi-weekly paycheck (every 14 days)
        if salary_day_counter % 14 == 0:
            transactions.append(Transaction(
                account_id=checking.id,
                date=cur_date,
                amount=3250.00,
                merchant="Acme Tech Direct Dep",
                category="Income",
                is_recurring=True,
                recurring_id=rec_by_merchant["Acme Tech Direct Dep"].id,
                confidence=0.99,
                notes="Bi-weekly direct deposit payroll"
            ))

        # Monthly 1st: Rent
        if cur_date.day == 1:
            transactions.append(Transaction(
                account_id=checking.id,
                date=cur_date,
                amount=-1850.00,
                merchant="Highland Park Properties (Rent)",
                category="Housing",
                is_recurring=True,
                recurring_id=rec_by_merchant["Highland Park Properties (Rent)"].id,
                confidence=0.98,
                notes="Monthly apartment lease payment"
            ))

        # Monthly 5th: Utilities
        if cur_date.day == 5:
            con_ed_amt = round(-110.0 - random.uniform(0, 18), 2)
            transactions.append(Transaction(
                account_id=checking.id,
                date=cur_date,
                amount=con_ed_amt,
                merchant="Con Edison Utilities",
                category="Utilities",
                is_recurring=True,
                recurring_id=rec_by_merchant["Con Edison Utilities"].id,
                confidence=0.92
            ))

        # Monthly 12th: Subscriptions & Phone
        if cur_date.day == 12:
            transactions.append(Transaction(
                account_id=credit_card.id,
                date=cur_date,
                amount=-85.00,
                merchant="Verizon Wireless",
                category="Utilities",
                is_recurring=True,
                recurring_id=rec_by_merchant["Verizon Wireless"].id,
                confidence=0.96
            ))
            transactions.append(Transaction(
                account_id=credit_card.id,
                date=cur_date,
                amount=-22.99,
                merchant="Netflix Standard 4K",
                category="Subscriptions",
                is_recurring=True,
                recurring_id=rec_by_merchant["Netflix Standard 4K"].id,
                confidence=0.98
            ))

        # Monthly 18th: Spotify (simulate recent price hike 45 days ago)
        if cur_date.day == 18:
            spotify_amt = -16.99 if (today - cur_date).days < 60 else -14.99
            transactions.append(Transaction(
                account_id=credit_card.id,
                date=cur_date,
                amount=spotify_amt,
                merchant="Spotify Premium Family",
                category="Subscriptions",
                is_recurring=True,
                recurring_id=rec_by_merchant["Spotify Premium Family"].id,
                confidence=0.95
            ))

        # Monthly 20th: Gym
        if cur_date.day == 20:
            transactions.append(Transaction(
                account_id=credit_card.id,
                date=cur_date,
                amount=-185.00,
                merchant="Equinox Fitness Club",
                category="Subscriptions",
                is_recurring=True,
                recurring_id=rec_by_merchant["Equinox Fitness Club"].id,
                confidence=0.97
            ))

        # Monthly 25th: Auto Insurance & Credit Card Auto-Payment
        if cur_date.day == 25:
            transactions.append(Transaction(
                account_id=checking.id,
                date=cur_date,
                amount=-135.00,
                merchant="Geico Auto Insurance",
                category="Insurance",
                is_recurring=True,
                recurring_id=rec_by_merchant["Geico Auto Insurance"].id,
                confidence=0.96
            ))
            # Monthly savings interest
            interest_amt = round(hysa.balance * (0.0475 / 12), 2)
            transactions.append(Transaction(
                account_id=hysa.id,
                date=cur_date,
                amount=interest_amt,
                merchant="Marcus Interest Payment",
                category="Income",
                is_recurring=True,
                confidence=0.95
            ))

        # Discretionary spending: 1 to 3 transactions per day
        num_daily = random.choices([0, 1, 2, 3], weights=[0.15, 0.45, 0.30, 0.10])[0]
        for _ in range(num_daily):
            merchant, cat, base_amt, spread, acct_id = random.choice(discretionary_merchants)
            amt = round(base_amt + random.uniform(-spread, spread), 2)
            transactions.append(Transaction(
                account_id=acct_id,
                date=cur_date,
                amount=amt,
                merchant=merchant,
                category=cat,
                is_recurring=False
            ))

        cur_date += timedelta(days=1)
        salary_day_counter += 1

    # Planted Anomalies:
    # 1. Duplicate transaction 3 days ago: Lyft charged twice within 3 minutes
    anomaly_date_1 = today - timedelta(days=3)
    transactions.append(Transaction(
        account_id=credit_card.id,
        date=anomaly_date_1,
        amount=-48.50,
        merchant="Lyft *Ride Trip",
        category="Transportation",
        is_recurring=False,
        is_anomaly=True,
        anomaly_reason="Duplicate charge suspected (identical amount and merchant within minutes)"
    ))
    transactions.append(Transaction(
        account_id=credit_card.id,
        date=anomaly_date_1,
        amount=-48.50,
        merchant="Lyft *Ride Trip",
        category="Transportation",
        is_recurring=False,
        is_anomaly=True,
        anomaly_reason="Duplicate charge suspected (identical amount and merchant within minutes)"
    ))

    # 2. Outlier Z-score anomaly 12 days ago: $685 charge at Best Buy
    anomaly_date_2 = today - timedelta(days=12)
    transactions.append(Transaction(
        account_id=credit_card.id,
        date=anomaly_date_2,
        amount=-685.00,
        merchant="Best Buy #902",
        category="Shopping",
        is_recurring=False,
        is_anomaly=True,
        anomaly_reason="Statistical spending spike: 3.8 standard deviations above your Shopping category average"
    ))

    db.add_all(transactions)
    db.commit()

    # 4. Budgets
    budgets_defs = [
        {"category": "Housing", "limit": 1850.00, "rollover": False},
        {"category": "Groceries", "limit": 550.00, "rollover": True},
        {"category": "Dining", "limit": 380.00, "rollover": False},
        {"category": "Utilities", "limit": 230.00, "rollover": False},
        {"category": "Subscriptions", "limit": 260.00, "rollover": False},
        {"category": "Transportation", "limit": 250.00, "rollover": True},
        {"category": "Shopping", "limit": 250.00, "rollover": True},
        {"category": "Health & Wellness", "limit": 100.00, "rollover": False},
    ]
    for b in budgets_defs:
        db.add(Budget(
            category=b["category"],
            monthly_limit=b["limit"],
            is_rollover_enabled=b["rollover"],
            rollover_amount=random.choice([0.0, 24.50, -18.20]) if b["rollover"] else 0.0,
            is_zero_based=False,
            allocated_income=b["limit"]
        ))
    db.commit()

    # 5. Holdings (Investment Portfolio)
    holdings_defs = [
        {"symbol": "VOO", "name": "Vanguard S&P 500 ETF", "shares": 32.0, "avg_cost": 445.20, "price": 492.50, "daily_change": 2.40, "asset_class": "Equities", "sector": "Broad Market"},
        {"symbol": "AAPL", "name": "Apple Inc.", "shares": 28.0, "avg_cost": 174.50, "price": 189.80, "daily_change": -0.85, "asset_class": "Equities", "sector": "Technology"},
        {"symbol": "MSFT", "name": "Microsoft Corporation", "shares": 16.0, "avg_cost": 382.10, "price": 425.60, "daily_change": 3.10, "asset_class": "Equities", "sector": "Technology"},
        {"symbol": "BND", "name": "Vanguard Total Bond Market", "shares": 45.0, "avg_cost": 72.00, "price": 73.15, "daily_change": 0.12, "asset_class": "Fixed Income", "sector": "Treasury/Bonds"},
        {"symbol": "BTC", "name": "Bitcoin (via spot ETF)", "shares": 0.15, "avg_cost": 54000.0, "price": 64200.0, "daily_change": 1250.0, "asset_class": "Crypto", "sector": "Digital Assets"},
    ]
    for h in holdings_defs:
        db.add(Holding(
            symbol=h["symbol"],
            name=h["name"],
            shares=h["shares"],
            avg_cost=h["avg_cost"],
            current_price=h["price"],
            daily_change=h["daily_change"],
            daily_change_pct=round((h["daily_change"] / h["price"]) * 100, 2),
            asset_class=h["asset_class"],
            sector=h["sector"]
        ))
    db.commit()

    # 6. Financial Goals
    goals_defs = [
        {"title": "Emergency Reserve (6 Months)", "target": 22000.0, "current": 18450.0, "target_date": today + timedelta(days=180), "monthly": 600.0, "expected_return": 0.0475, "volatility": 0.02},
        {"title": "Home Down Payment", "target": 90000.0, "current": 28000.0, "target_date": today + timedelta(days=1200), "monthly": 1250.0, "expected_return": 0.075, "volatility": 0.14},
    ]
    for g in goals_defs:
        db.add(FinancialGoal(
            title=g["title"],
            target_amount=g["target"],
            current_amount=g["current"],
            target_date=g["target_date"],
            monthly_contribution=g["monthly"],
            expected_return=g["expected_return"],
            volatility=g["volatility"],
            is_inflation_adjusted=True
        ))
    db.commit()

    return {
        "status": "seeded",
        "accounts_count": 3,
        "transactions_count": len(transactions),
        "recurring_count": len(recurring_models),
        "budgets_count": len(budgets_defs),
        "holdings_count": len(holdings_defs),
        "goals_count": len(goals_defs),
    }
