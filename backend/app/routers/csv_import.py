import csv
import io
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Dict, Any, List, Optional
from datetime import datetime, date
from app.database.session import get_db
from app.database.models import Transaction, Account

router = APIRouter(prefix="/api/import", tags=["import"])

class CSVImportMapping(BaseModel):
    account_id: int
    date_col: str = "Date"
    merchant_col: str = "Merchant"
    amount_col: str = "Amount"
    category_col: Optional[str] = "Category"
    csv_text: str

class BankFeedAdapter:
    """Clean interface for bank data connections (Plaid Sandbox or Synthetic generator)"""
    def get_accounts(self) -> List[Dict[str, Any]]:
        raise NotImplementedError
    def get_transactions(self, start_date: date, end_date: date) -> List[Dict[str, Any]]:
        raise NotImplementedError

class PlaidSandboxAdapter(BankFeedAdapter):
    """Plaid Sandbox Mock Adapter providing sample bank feed behind unified interface"""
    def __init__(self, client_id: str = "", secret: str = ""):
        self.client_id = client_id
        self.secret = secret

    def get_accounts(self) -> List[Dict[str, Any]]:
        return [
            {"account_id": "plaid_chk_01", "name": "Plaid Checking Sandbox", "type": "depository", "subtype": "checking", "balance": 5240.10},
            {"account_id": "plaid_sav_01", "name": "Plaid Savings Sandbox", "type": "depository", "subtype": "savings", "balance": 12850.00},
            {"account_id": "plaid_crd_01", "name": "Plaid Credit Card Sandbox", "type": "credit", "subtype": "credit card", "balance": -450.25},
        ]

    def get_transactions(self, start_date: date, end_date: date) -> List[Dict[str, Any]]:
        return [
            {"transaction_id": "plaid_tx_01", "account_id": "plaid_chk_01", "amount": 2500.00, "date": "2026-11-15", "merchant": "United Airlines", "category": "Travel"},
            {"transaction_id": "plaid_tx_02", "account_id": "plaid_chk_01", "amount": -12.50, "date": "2026-11-16", "merchant": "Uber", "category": "Transportation"},
            {"transaction_id": "plaid_tx_03", "account_id": "plaid_crd_01", "amount": -89.40, "date": "2026-11-17", "merchant": "Whole Foods", "category": "Groceries"},
        ]

@router.get("/plaid/sandbox")
def get_plaid_sandbox_feed():
    adapter = PlaidSandboxAdapter()
    return {
        "status": "connected",
        "institution": "Plaid Sandbox Test Bank",
        "accounts": adapter.get_accounts(),
        "recent_transactions": adapter.get_transactions(date.today(), date.today())
    }

@router.post("/csv")
def import_csv_transactions(
    req: CSVImportMapping,
    db: Session = Depends(get_db)
):
    account = db.query(Account).filter(Account.id == req.account_id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")

    f = io.StringIO(req.csv_text.strip())
    reader = csv.DictReader(f)

    imported_count = 0
    errors = []

    for row_idx, row in enumerate(reader, start=1):
        try:
            # Parse Date
            raw_date = row.get(req.date_col, "").strip()
            tx_date = None
            for fmt in ("%Y-%m-%d", "%m/%d/%Y", "%d/%m/%Y", "%Y/%m/%d", "%m-%d-%Y"):
                try:
                    tx_date = datetime.strptime(raw_date, fmt).date()
                    break
                except ValueError:
                    continue
            if not tx_date:
                errors.append(f"Row {row_idx}: could not parse date '{raw_date}'")
                continue

            # Parse Merchant
            merchant = row.get(req.merchant_col, "").strip() or "Unknown Merchant"

            # Parse Amount
            raw_amt = row.get(req.amount_col, "").replace("$", "").replace(",", "").strip()
            amount = float(raw_amt)

            # Category
            category = "Other"
            if req.category_col and req.category_col in row:
                category = row.get(req.category_col, "Other").strip() or "Other"

            tx = Transaction(
                account_id=account.id,
                date=tx_date,
                amount=amount,
                merchant=merchant,
                category=category,
                notes="Imported via CSV"
            )
            db.add(tx)
            imported_count += 1
        except Exception as e:
            errors.append(f"Row {row_idx}: {str(e)}")

    db.commit()
    return {
        "success": True,
        "imported_count": imported_count,
        "error_count": len(errors),
        "errors": errors[:5],
        "message": f"Successfully imported {imported_count} transactions into {account.name}"
    }
