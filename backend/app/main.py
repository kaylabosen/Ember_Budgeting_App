import io
import csv
from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, Response
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from app.config import settings
from app.database.session import engine, Base, get_db, init_db
from app.database import models
from app.integrations.synthetic_generator import seed_database
from app.routers import dashboard, transactions, analytics, budgets, bills, csv_import, quantitative, portfolio, insights

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    db = next(get_db())
    try:
        count = db.query(models.Account).count()
        if count == 0:
            print("[Ember] Initializing database with synthetic financial data...")
            seed_database(db)
            print("[Ember] Database successfully seeded.")
    finally:
        db.close()
    yield

app = FastAPI(
    title="Ember API",
    description="Quantitative Personal Finance and Budgeting Engine",
    version="1.0.0",
    lifespan=lifespan
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(dashboard.router)
app.include_router(transactions.router)
app.include_router(analytics.router)
app.include_router(budgets.router)
app.include_router(bills.router)
app.include_router(csv_import.router)
app.include_router(quantitative.router)
app.include_router(portfolio.router)
app.include_router(insights.router)

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "env": settings.ENV,
        "sample_data": True,
        "version": "1.0.0"
    }

@app.post("/api/seed")
def reseed_database(db: Session = Depends(get_db)):
    result = seed_database(db)
    return {"message": "Database reseeded successfully", "result": result}

@app.delete("/api/data/reset")
def delete_all_data(db: Session = Depends(get_db)):
    """Trust and Privacy feature: Delete all user data"""
    db.query(models.Transaction).delete()
    db.query(models.RecurringItem).delete()
    db.query(models.Budget).delete()
    db.query(models.Holding).delete()
    db.query(models.FinancialGoal).delete()
    db.query(models.Account).delete()
    db.commit()
    return {"success": True, "message": "All user data securely wiped"}

@app.get("/api/export/csv")
def export_transactions_csv(db: Session = Depends(get_db)):
    """Trust and Privacy feature: CSV export of all transactions"""
    txs = db.query(models.Transaction).order_by(models.Transaction.date.desc()).all()
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "Date", "Account ID", "Merchant", "Category", "Amount", "Is Recurring", "Is Anomaly", "Notes"])
    for t in txs:
        writer.writerow([t.id, t.date.isoformat(), t.account_id, t.merchant, t.category, t.amount, t.is_recurring, t.is_anomaly, t.notes or ""])
    
    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=ember_transactions.csv"}
    )
