"""
Financial Health Score & Emergency Fund Runway Calculation Engine.
Provides a 100-point transparent score composed of 4 quantitative pillars.

Mathematical Formulation:
Total Score = S_savings + S_debt + S_runway + S_budget (0 to 100 points)

1. Savings Rate Pillar (25 Points):
   Savings Rate SR = Monthly Net Savings / Monthly Gross Income
   - If SR >= 20%: 25 points
   - If 15% <= SR < 20%: 20 points
   - If 10% <= SR < 15%: 15 points
   - If 5% <= SR < 10%: 10 points
   - If 0% <= SR < 5%: 5 points
   - If SR < 0%: 0 points

2. Debt-to-Income / Debt Burden Pillar (25 Points):
   Debt-to-Income DTI = Monthly Debt Obligations / Monthly Gross Income
   - If DTI <= 10%: 25 points
   - If 10% < DTI <= 20%: 20 points
   - If 20% < DTI <= 35%: 15 points
   - If 35% < DTI <= 45%: 8 points
   - If DTI > 45%: 0 points

3. Emergency Fund Runway Pillar (25 Points):
   Runway Months M = Liquid Cash (Checking + Savings) / Monthly Essential Living Expenses
   Essential expenses = Housing + Utilities + Groceries + Debt Minimums
   Recommended Target = 6.0 Months (Stable single/dual income baseline)
   - If M >= 6.0: 25 points
   - If 3.0 <= M < 6.0: Linear interpolation: 15 + 10 * ((M - 3.0) / 3.0)
   - If 1.0 <= M < 3.0: Linear interpolation: 5 + 10 * ((M - 1.0) / 2.0)
   - If M < 1.0: 5 * M

4. Budget Adherence Pillar (25 Points):
   Adherence Ratio AR = 1.0 - (Total Monthly Overspend / Total Monthly Budget)
   - If AR >= 1.0 (on or under budget): 25 points
   - If 0.8 <= AR < 1.0: 20 points
   - If 0.6 <= AR < 0.8: 12 points
   - If AR < 0.6: max(0.0, 25 * AR)

Reference:
Consumer Financial Protection Bureau (CFPB). Financial Well-Being Scale.
Federal Reserve Bulletin (2023). Economic Well-Being of U.S. Households.
"""

from typing import Dict, Any

def compute_emergency_runway(
    liquid_cash: float,
    monthly_essential_expenses: float,
    income_stability: str = "medium"  # low, medium, high
) -> Dict[str, Any]:
    """Computes exact months of runway and target recommendation based on income stability."""
    target_months = 3.0 if income_stability == "high" else (6.0 if income_stability == "medium" else 9.0)
    
    monthly_burn = max(100.0, monthly_essential_expenses)
    runway_months = round(float(liquid_cash / monthly_burn), 1)

    target_amount = round(monthly_burn * target_months, 2)
    gap = round(max(0.0, target_amount - liquid_cash), 2)
    is_funded = runway_months >= target_months

    return {
        "liquid_cash": round(liquid_cash, 2),
        "monthly_essential_expenses": round(monthly_burn, 2),
        "runway_months": runway_months,
        "recommended_target_months": target_months,
        "target_amount": target_amount,
        "funding_gap": gap,
        "is_fully_funded": is_funded,
        "status_description": f"You have {runway_months} months of essential runway ({'Adequate' if is_funded else 'Short of 6-month target'})."
    }

def compute_financial_health_score(
    monthly_income: float,
    monthly_savings: float,
    monthly_debt_payments: float,
    liquid_cash: float,
    monthly_essential_expenses: float,
    total_monthly_budget: float,
    total_monthly_spent: float
) -> Dict[str, Any]:
    """
    Computes a completely transparent 0-100 Financial Health Score with component grades.
    """
    # 1. Savings Rate
    savings_rate = (monthly_savings / monthly_income) if monthly_income > 0 else 0.0
    if savings_rate >= 0.20:
        savings_pts = 25.0
    elif savings_rate >= 0.15:
        savings_pts = 20.0
    elif savings_rate >= 0.10:
        savings_pts = 15.0
    elif savings_rate >= 0.05:
        savings_pts = 10.0
    elif savings_rate > 0:
        savings_pts = 5.0
    else:
        savings_pts = 0.0

    # 2. Debt Burden / DTI
    dti = (monthly_debt_payments / monthly_income) if monthly_income > 0 else 0.0
    if dti <= 0.10:
        debt_pts = 25.0
    elif dti <= 0.20:
        debt_pts = 20.0
    elif dti <= 0.35:
        debt_pts = 15.0
    elif dti <= 0.45:
        debt_pts = 8.0
    else:
        debt_pts = 0.0

    # 3. Emergency Runway
    runway_data = compute_emergency_runway(liquid_cash, monthly_essential_expenses)
    m = runway_data["runway_months"]
    if m >= 6.0:
        runway_pts = 25.0
    elif m >= 3.0:
        runway_pts = 15.0 + 10.0 * ((m - 3.0) / 3.0)
    elif m >= 1.0:
        runway_pts = 5.0 + 10.0 * ((m - 1.0) / 2.0)
    else:
        runway_pts = max(0.0, 5.0 * m)
    runway_pts = min(25.0, round(runway_pts, 1))

    # 4. Budget Adherence
    overspend = max(0.0, total_monthly_spent - total_monthly_budget)
    adherence = 1.0 - (overspend / total_monthly_budget) if total_monthly_budget > 0 else 1.0
    if adherence >= 1.0:
        budget_pts = 25.0
    elif adherence >= 0.8:
        budget_pts = 20.0
    elif adherence >= 0.6:
        budget_pts = 12.0
    else:
        budget_pts = max(0.0, round(25.0 * adherence, 1))

    total_score = round(savings_pts + debt_pts + runway_pts + budget_pts, 0)
    total_score = max(0, min(100, int(total_score)))

    # Grade tier
    if total_score >= 85:
        tier = "Excellent"
        color = "#10B981"
    elif total_score >= 70:
        tier = "Good"
        color = "#3B82F6"
    elif total_score >= 50:
        tier = "Fair"
        color = "#F59E0B"
    else:
        tier = "Needs Attention"
        color = "#EF4444"

    return {
        "score": total_score,
        "tier": tier,
        "tier_color": color,
        "pillars": {
            "savings_rate": {
                "score": savings_pts,
                "max": 25,
                "value_pct": round(savings_rate * 100.0, 1),
                "label": f"Saving {savings_rate * 100.0:.1f}% of gross income"
            },
            "debt_to_income": {
                "score": debt_pts,
                "max": 25,
                "value_pct": round(dti * 100.0, 1),
                "label": f"Debt payments are {dti * 100.0:.1f}% of income"
            },
            "emergency_runway": {
                "score": runway_pts,
                "max": 25,
                "months": m,
                "label": f"{m:.1f} months of essential runway"
            },
            "budget_adherence": {
                "score": budget_pts,
                "max": 25,
                "adherence_pct": round(adherence * 100.0, 1),
                "label": f"Operating within {adherence * 100.0:.0f}% of budget limit"
            }
        },
        "runway_analysis": runway_data
    }
