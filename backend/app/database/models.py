from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Date, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from app.database.session import Base

def utc_now():
    return datetime.now(timezone.utc)

class Account(Base):
    __tablename__ = "accounts"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    type = Column(String(50), nullable=False)  # checking, savings, credit, investment, loan
    balance = Column(Float, nullable=False, default=0.0)
    available_balance = Column(Float, nullable=True)
    currency = Column(String(10), default="USD")
    masked_number = Column(String(20), default="•••• 4242")
    institution = Column(String(100), default="Chase Bank")
    apy = Column(Float, default=0.0)  # for savings / checking
    apr = Column(Float, default=0.0)  # for debt / credit
    credit_limit = Column(Float, nullable=True)
    minimum_payment = Column(Float, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utc_now)

    transactions = relationship("Transaction", back_populates="account", cascade="all, delete-orphan")


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    account_id = Column(Integer, ForeignKey("accounts.id"), nullable=False)
    date = Column(Date, nullable=False, index=True)
    amount = Column(Float, nullable=False)  # Positive = income/credit, Negative = expense/debit
    merchant = Column(String(150), nullable=False, index=True)
    category = Column(String(100), nullable=False, index=True)
    pending = Column(Boolean, default=False)
    is_recurring = Column(Boolean, default=False)
    recurring_id = Column(Integer, ForeignKey("recurring_items.id"), nullable=True)
    confidence = Column(Float, default=0.0)  # recurring confidence 0.0 - 1.0
    is_anomaly = Column(Boolean, default=False)
    anomaly_reason = Column(String(255), nullable=True)
    notes = Column(Text, nullable=True)
    tags = Column(String(255), nullable=True)  # comma separated
    split_parent_id = Column(Integer, ForeignKey("transactions.id"), nullable=True)
    created_at = Column(DateTime, default=utc_now)

    account = relationship("Account", back_populates="transactions")
    recurring_item = relationship("RecurringItem", back_populates="transactions")


class RecurringItem(Base):
    __tablename__ = "recurring_items"

    id = Column(Integer, primary_key=True, index=True)
    merchant = Column(String(150), nullable=False, unique=True, index=True)
    category = Column(String(100), nullable=False)
    expected_amount = Column(Float, nullable=False)  # Negative value for bill
    interval_days = Column(Integer, default=30)  # 7, 14, 30, 365
    next_date = Column(Date, nullable=False)
    confidence = Column(Float, default=1.0)
    status = Column(String(50), default="active")  # active, paused, canceled
    last_amount = Column(Float, nullable=True)
    previous_amount = Column(Float, nullable=True)
    price_hike_detected = Column(Boolean, default=False)
    auto_pay = Column(Boolean, default=True)
    cancellation_url = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=utc_now)

    transactions = relationship("Transaction", back_populates="recurring_item")


class Budget(Base):
    __tablename__ = "budgets"

    id = Column(Integer, primary_key=True, index=True)
    category = Column(String(100), unique=True, nullable=False)
    monthly_limit = Column(Float, nullable=False)
    rollover_amount = Column(Float, default=0.0)
    is_rollover_enabled = Column(Boolean, default=False)
    is_zero_based = Column(Boolean, default=False)
    allocated_income = Column(Float, default=0.0)


class Holding(Base):
    __tablename__ = "holdings"

    id = Column(Integer, primary_key=True, index=True)
    symbol = Column(String(20), unique=True, nullable=False, index=True)
    name = Column(String(150), nullable=False)
    shares = Column(Float, nullable=False)
    avg_cost = Column(Float, nullable=False)
    current_price = Column(Float, nullable=False)
    daily_change = Column(Float, default=0.0)
    daily_change_pct = Column(Float, default=0.0)
    asset_class = Column(String(50), default="Equities")  # Equities, Fixed Income, Crypto, Real Estate, Cash
    sector = Column(String(100), default="Technology")
    last_updated = Column(DateTime, default=utc_now)


class FinancialGoal(Base):
    __tablename__ = "financial_goals"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(150), nullable=False)
    target_amount = Column(Float, nullable=False)
    current_amount = Column(Float, default=0.0)
    target_date = Column(Date, nullable=False)
    monthly_contribution = Column(Float, default=0.0)
    expected_return = Column(Float, default=0.07)  # 7%
    volatility = Column(Float, default=0.15)  # 15% standard deviation
    is_inflation_adjusted = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utc_now)


class EconomicCache(Base):
    __tablename__ = "economic_cache"

    id = Column(Integer, primary_key=True, index=True)
    series_id = Column(String(50), unique=True, nullable=False, index=True)
    data_json = Column(Text, nullable=False)
    source = Column(String(50), default="FRED")
    updated_at = Column(DateTime, default=utc_now)
