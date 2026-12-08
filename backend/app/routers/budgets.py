from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Dict, Any, List, Optional
from datetime import date
from collections import defaultdict
from app.database.session import get_db
from app.database.models import Budget, Transaction
from app.calculations.budgets import calculate_effective_budget, compute_zero_based_allocation

router = APIRouter(prefix="/api/budgets", tags=["budgets"])

class UpdateBudgetRequest(BaseModel):
    monthly_limit: float
    is_rollover_enabled: Optional[bool] = None
    is_zero_based: Optional[bool] = None

class CreateBudgetRequest(BaseModel):
    category: str
    monthly_limit: float
    is_rollover_enabled: bool = False

class ZeroBasedAllocationRequest(BaseModel):
    monthly_income: float
    savings_allocation: float = 600.0
    debt_allocation: float = 400.0
    allocations: List[Dict[str, Any]]

@router.get("")
def get_budgets_summary(db: Session = Depends(get_db)) -> Dict[str, Any]:
    budgets = db.query(Budget).order_by(Budget.monthly_limit.desc()).all()
    today = date.today()
    first_of_month = today.replace(day=1)

    # Current month spending per category
    txs = db.query(Transaction).filter(
        Transaction.date >= first_of_month,
        Transaction.date <= today,
        Transaction.amount < 0
    ).all()

    spending_by_cat = defaultdict(float)
    for t in txs:
        spending_by_cat[t.category] += abs(t.amount)

    items = []
    total_budgeted = 0.0
    total_spent = 0.0

    for b in budgets:
        spent = spending_by_cat.get(b.category, 0.0)
        eff = calculate_effective_budget(
            base_limit=b.monthly_limit,
            rollover_enabled=b.is_rollover_enabled,
            rollover_balance=b.rollover_amount or 0.0,
            current_spent=spent
        )
        total_budgeted += eff["effective_limit"]
        total_spent += spent

        items.append({
            "id": b.id,
            "category": b.category,
            "base_limit": b.monthly_limit,
            "rollover_amount": b.rollover_amount or 0.0,
            "is_rollover_enabled": b.is_rollover_enabled,
            "is_zero_based": b.is_zero_based,
            "effective_limit": eff["effective_limit"],
            "current_spent": eff["current_spent"],
            "remaining": eff["remaining"],
            "pct_used": eff["pct_used"],
            "is_over_budget": eff["is_over_budget"]
        })

    # Zero-based computation against typical bi-weekly payroll $3,250 * 2 = $6,500
    monthly_income = 6500.0
    zbb = compute_zero_based_allocation(
        monthly_income=monthly_income,
        category_allocations=[{"category": i["category"], "amount": i["base_limit"]} for i in items],
        savings_allocation=1200.0,
        debt_allocation=400.0
    )

    return {
        "total_budgeted": round(total_budgeted, 2),
        "total_spent": round(total_spent, 2),
        "total_remaining": round(max(0.0, total_budgeted - total_spent), 2),
        "items": items,
        "zero_based": zbb
    }

@router.put("/{budget_id}")
def update_budget(
    budget_id: int,
    req: UpdateBudgetRequest,
    db: Session = Depends(get_db)
):
    b = db.query(Budget).filter(Budget.id == budget_id).first()
    if not b:
        raise HTTPException(status_code=404, detail="Budget not found")

    b.monthly_limit = req.monthly_limit
    if req.is_rollover_enabled is not None:
        b.is_rollover_enabled = req.is_rollover_enabled
    if req.is_zero_based is not None:
        b.is_zero_based = req.is_zero_based

    db.commit()
    return {"success": True, "message": f"Updated budget for {b.category}"}

@router.post("")
def create_budget(
    req: CreateBudgetRequest,
    db: Session = Depends(get_db)
):
    existing = db.query(Budget).filter(Budget.category == req.category).first()
    if existing:
        existing.monthly_limit = req.monthly_limit
        existing.is_rollover_enabled = req.is_rollover_enabled
        db.commit()
        return {"success": True, "id": existing.id, "message": "Updated existing category budget"}

    new_b = Budget(
        category=req.category,
        monthly_limit=req.monthly_limit,
        is_rollover_enabled=req.is_rollover_enabled,
        rollover_amount=0.0
    )
    db.add(new_b)
    db.commit()
    return {"success": True, "id": new_b.id, "message": "Created new category budget"}

@router.post("/zero-based/balance")
def balance_zero_based(
    req: ZeroBasedAllocationRequest,
    db: Session = Depends(get_db)
):
    result = compute_zero_based_allocation(
        monthly_income=req.monthly_income,
        category_allocations=req.allocations,
        savings_allocation=req.savings_allocation,
        debt_allocation=req.debt_allocation
    )
    return result
