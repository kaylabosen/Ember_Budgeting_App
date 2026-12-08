from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Dict, Any, List, Optional
from datetime import date, timedelta
from collections import defaultdict
from app.database.session import get_db
from app.database.models import RecurringItem, Transaction, Account
from app.calculations.recurring import detect_recurring_charges, check_low_balance_warning

router = APIRouter(prefix="/api/bills", tags=["bills"])

class UpdateBillStatusRequest(BaseModel):
    status: str  # active, paused, canceled

@router.get("")
def get_bills_and_subscriptions(db: Session = Depends(get_db)) -> Dict[str, Any]:
    bills = db.query(RecurringItem).filter(RecurringItem.expected_amount < 0).order_by(RecurringItem.next_date.asc()).all()
    today = date.today()

    # Active bills
    active_bills = [b for b in bills if b.status == "active"]

    # Monthly and Annual Cost Totals
    monthly_total = 0.0
    annual_total = 0.0
    for b in active_bills:
        amt = abs(b.expected_amount)
        interval = b.interval_days or 30
        monthly_total += amt * (30.416 / interval)
        annual_total += amt * (365.0 / interval)

    # Price hike alerts
    hikes = [
        {
            "id": b.id,
            "merchant": b.merchant,
            "current_amount": abs(b.expected_amount),
            "previous_amount": abs(b.previous_amount) if b.previous_amount else abs(b.expected_amount),
            "difference": round(abs(b.expected_amount) - (abs(b.previous_amount) if b.previous_amount else abs(b.expected_amount)), 2)
        }
        for b in bills if b.price_hike_detected
    ]

    # Checking account for low-balance warning
    checking = db.query(Account).filter(Account.type == "checking").first()
    checking_balance = checking.balance if checking else 0.0

    # Next paycheck date
    salary = db.query(RecurringItem).filter(RecurringItem.category == "Income", RecurringItem.expected_amount > 0).first()
    next_paycheck_date = salary.next_date if salary and salary.next_date >= today else (today + timedelta(days=14))

    # Low-balance warning calculation
    bills_dicts = [
        {
            "id": b.id,
            "merchant": b.merchant,
            "expected_amount": b.expected_amount,
            "next_date": b.next_date
        }
        for b in active_bills
    ]
    low_balance = check_low_balance_warning(
        current_balance=checking_balance,
        upcoming_bills=bills_dicts,
        next_paycheck_date=next_paycheck_date,
        safety_buffer=200.0
    )

    # Monthly Calendar breakdown (Group by day of month 1..31)
    calendar_days = defaultdict(list)
    for b in active_bills:
        day_of_month = b.next_date.day
        calendar_days[day_of_month].append({
            "id": b.id,
            "merchant": b.merchant,
            "amount": abs(b.expected_amount),
            "category": b.category,
            "next_date": b.next_date.isoformat(),
            "price_hike": b.price_hike_detected
        })

    items = [
        {
            "id": b.id,
            "merchant": b.merchant,
            "category": b.category,
            "amount": abs(b.expected_amount),
            "interval_days": b.interval_days,
            "next_date": b.next_date.isoformat(),
            "days_away": (b.next_date - today).days,
            "confidence": b.confidence,
            "status": b.status,
            "auto_pay": b.auto_pay,
            "price_hike_detected": b.price_hike_detected,
            "last_amount": abs(b.last_amount) if b.last_amount else abs(b.expected_amount),
            "previous_amount": abs(b.previous_amount) if b.previous_amount else abs(b.expected_amount)
        }
        for b in bills
    ]

    return {
        "monthly_total": round(monthly_total, 2),
        "annual_total": round(annual_total, 2),
        "total_active_count": len(active_bills),
        "items": items,
        "price_hikes": hikes,
        "low_balance_alert": low_balance,
        "calendar_by_day": dict(calendar_days)
    }

@router.post("/detect")
def run_recurring_detection(db: Session = Depends(get_db)):
    """Runs automated detection algorithm over entire transaction stream and updates recurring table."""
    txs = db.query(Transaction).all()
    tx_dicts = [
        {
            "merchant": t.merchant,
            "category": t.category,
            "amount": t.amount,
            "date": t.date
        }
        for t in txs
    ]

    detected = detect_recurring_charges(tx_dicts)

    created_or_updated = 0
    for d in detected:
        existing = db.query(RecurringItem).filter(RecurringItem.merchant == d["merchant"]).first()
        if existing:
            existing.confidence = d["confidence"]
            existing.expected_amount = -d["expected_amount"]
            existing.interval_days = d["interval_days"]
            existing.price_hike_detected = d["price_hike_detected"]
            existing.last_amount = -d["expected_amount"]
            existing.previous_amount = -d["previous_amount"]
        else:
            new_r = RecurringItem(
                merchant=d["merchant"],
                category=d["category"],
                expected_amount=-d["expected_amount"],
                interval_days=d["interval_days"],
                next_date=date.fromisoformat(d["next_date"]),
                confidence=d["confidence"],
                status="active",
                last_amount=-d["expected_amount"],
                previous_amount=-d["previous_amount"],
                price_hike_detected=d["price_hike_detected"],
                auto_pay=True
            )
            db.add(new_r)
        created_or_updated += 1

    db.commit()
    return {
        "success": True,
        "detected_count": len(detected),
        "message": f"Successfully analyzed transactions and identified {len(detected)} recurring items."
    }

@router.put("/{bill_id}/status")
def update_bill_status(
    bill_id: int,
    req: UpdateBillStatusRequest,
    db: Session = Depends(get_db)
):
    b = db.query(RecurringItem).filter(RecurringItem.id == bill_id).first()
    if not b:
        raise HTTPException(status_code=404, detail="Bill not found")

    if req.status not in ["active", "paused", "canceled"]:
        raise HTTPException(status_code=400, detail="Invalid status. Must be active, paused, or canceled.")

    b.status = req.status
    db.commit()
    return {"success": True, "message": f"Updated '{b.merchant}' status to {req.status}"}
