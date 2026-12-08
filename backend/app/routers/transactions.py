from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Dict, Any, List, Optional
from datetime import date
from pydantic import BaseModel
from app.database.session import get_db
from app.database.models import Transaction, Account

router = APIRouter(prefix="/api/transactions", tags=["transactions"])

class RecategorizeRequest(BaseModel):
    category: str
    apply_to_all_matching_merchants: bool = False

class SplitItem(BaseModel):
    category: str
    amount: float
    notes: Optional[str] = None

class SplitRequest(BaseModel):
    splits: List[SplitItem]

class UpdateTransactionRequest(BaseModel):
    category: Optional[str] = None
    notes: Optional[str] = None
    tags: Optional[str] = None

@router.get("")
def list_transactions(
    search: Optional[str] = None,
    category: Optional[str] = None,
    account_id: Optional[int] = None,
    is_anomaly: Optional[bool] = None,
    is_recurring: Optional[bool] = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    query = db.query(Transaction)

    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            (Transaction.merchant.ilike(search_filter)) |
            (Transaction.notes.ilike(search_filter)) |
            (Transaction.category.ilike(search_filter))
        )
    if category and category != "All":
        query = query.filter(Transaction.category == category)
    if account_id:
        query = query.filter(Transaction.account_id == account_id)
    if is_anomaly is not None:
        query = query.filter(Transaction.is_anomaly == is_anomaly)
    if is_recurring is not None:
        query = query.filter(Transaction.is_recurring == is_recurring)

    total_count = query.count()
    txs = query.order_by(Transaction.date.desc(), Transaction.id.desc()).offset(offset).limit(limit).all()

    # Get unique categories for filter bar
    categories = [c[0] for c in db.query(Transaction.category).distinct().order_by(Transaction.category).all()]

    return {
        "total": total_count,
        "offset": offset,
        "limit": limit,
        "categories": categories,
        "items": [
            {
                "id": t.id,
                "date": t.date.isoformat(),
                "amount": t.amount,
                "merchant": t.merchant,
                "category": t.category,
                "account_id": t.account_id,
                "pending": t.pending,
                "is_recurring": t.is_recurring,
                "confidence": t.confidence,
                "is_anomaly": t.is_anomaly,
                "anomaly_reason": t.anomaly_reason,
                "notes": t.notes,
                "tags": t.tags.split(",") if t.tags else []
            }
            for t in txs
        ]
    }

@router.post("/{tx_id}/recategorize")
def recategorize_transaction(
    tx_id: int,
    req: RecategorizeRequest,
    db: Session = Depends(get_db)
):
    target = db.query(Transaction).filter(Transaction.id == tx_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    count_updated = 1
    old_cat = target.category
    target.category = req.category

    if req.apply_to_all_matching_merchants:
        matching = db.query(Transaction).filter(
            Transaction.merchant == target.merchant,
            Transaction.id != target.id
        ).all()
        for m in matching:
            m.category = req.category
        count_updated += len(matching)

    db.commit()
    return {
        "success": True,
        "tx_id": tx_id,
        "new_category": req.category,
        "updated_count": count_updated,
        "message": f"Updated {count_updated} transaction(s) for merchant '{target.merchant}'"
    }

@router.post("/{tx_id}/split")
def split_transaction(
    tx_id: int,
    req: SplitRequest,
    db: Session = Depends(get_db)
):
    target = db.query(Transaction).filter(Transaction.id == tx_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="Transaction not found")

    split_sum = sum(s.amount for s in req.splits)
    if round(split_sum, 2) != round(target.amount, 2):
        raise HTTPException(
            status_code=400,
            detail=f"Sum of splits (${split_sum:.2f}) must match original amount (${target.amount:.2f})"
        )

    # First split replaces target
    target.category = req.splits[0].category
    target.amount = req.splits[0].amount
    if req.splits[0].notes:
        target.notes = req.splits[0].notes

    # Additional splits created as child transactions
    for s in req.splits[1:]:
        child = Transaction(
            account_id=target.account_id,
            date=target.date,
            amount=s.amount,
            merchant=f"{target.merchant} (Split)",
            category=s.category,
            notes=s.notes,
            split_parent_id=target.id
        )
        db.add(child)

    db.commit()
    return {"success": True, "message": "Transaction split successfully"}

@router.put("/{tx_id}")
def update_transaction(
    tx_id: int,
    req: UpdateTransactionRequest,
    db: Session = Depends(get_db)
):
    target = db.query(Transaction).filter(Transaction.id == tx_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="Transaction not found")

    if req.category is not None:
        target.category = req.category
    if req.notes is not None:
        target.notes = req.notes
    if req.tags is not None:
        target.tags = req.tags

    db.commit()
    return {"success": True, "transaction": {"id": target.id, "category": target.category, "notes": target.notes, "tags": target.tags}}
