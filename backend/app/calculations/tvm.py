"""
Time Value of Money (TVM) Calculation Engine.
Pure functions for financial modeling, future value, present value, and amortization.

Mathematical Definitions & References:
1. Future Value of an Ordinary Annuity with Initial Principal:
   Formula:
   FV = PV * (1 + r)^n + PMT * [((1 + r)^n - 1) / r]
   where:
   - PV = Initial Present Value (Principal)
   - PMT = Periodic payment made at the end of each period
   - r = Periodic interest rate (annual_rate / periods_per_year)
   - n = Total number of compounding periods (years * periods_per_year)
   Reference:
   Brealey, R. A., Myers, S. C., & Allen, F. (2020). Principles of Corporate Finance (13th ed.). McGraw-Hill. Chapter 2.

2. Present Value of a Future Sum and Annuity:
   Formula:
   PV = [FV - PMT * (((1 + r)^n - 1) / r)] / (1 + r)^n

3. Required Monthly Contribution (PMT):
   Formula:
   PMT = [FV - PV * (1 + r)^n] / [((1 + r)^n - 1) / r]
   Assumptions:
   - Compounding occurs at the end of each period.
   - Payments are made at the end of each period (ordinary annuity).
   - Interest rate r > 0. If r = 0, PMT = (FV - PV) / n.

4. Compound Growth vs Linear Comparison:
   Computes period-by-period trajectory of:
   - Total Contributions (PV + n * PMT)
   - Total Wealth with Compound Interest (FV)
   - Compound Interest Earned (FV - Contributions)
"""

from typing import Dict, Any, List

def calculate_future_value(
    present_value: float,
    periodic_payment: float,
    annual_rate: float,
    years: float,
    periods_per_year: int = 12
) -> float:
    """Calculates the future value of an initial investment and recurring periodic contributions."""
    n = int(years * periods_per_year)
    if n <= 0:
        return float(present_value)
    
    r = annual_rate / periods_per_year
    if abs(r) < 1e-9:
        return round(float(present_value + periodic_payment * n), 2)

    compounded_principal = present_value * ((1.0 + r) ** n)
    annuity_fv = periodic_payment * (((1.0 + r) ** n - 1.0) / r)
    return round(float(compounded_principal + annuity_fv), 2)

def calculate_present_value(
    future_value: float,
    periodic_payment: float,
    annual_rate: float,
    years: float,
    periods_per_year: int = 12
) -> float:
    """Calculates the present value required today to reach a target future value."""
    n = int(years * periods_per_year)
    if n <= 0:
        return float(future_value)

    r = annual_rate / periods_per_year
    if abs(r) < 1e-9:
        return round(float(future_value - periodic_payment * n), 2)

    discount_factor = (1.0 + r) ** n
    annuity_fv = periodic_payment * (((1.0 + r) ** n - 1.0) / r)
    pv = (future_value - annuity_fv) / discount_factor
    return round(float(pv), 2)

def calculate_required_payment(
    target_future_value: float,
    current_present_value: float,
    annual_rate: float,
    years: float,
    periods_per_year: int = 12
) -> float:
    """Calculates the monthly/periodic contribution required to reach a savings target."""
    n = int(years * periods_per_year)
    if n <= 0:
        return 0.0

    r = annual_rate / periods_per_year
    if abs(r) < 1e-9:
        needed = target_future_value - current_present_value
        return round(float(max(0.0, needed / n)), 2)

    compounded_principal = current_present_value * ((1.0 + r) ** n)
    needed = target_future_value - compounded_principal
    if needed <= 0:
        return 0.0

    annuity_factor = ((1.0 + r) ** n - 1.0) / r
    pmt = needed / annuity_factor
    return round(float(pmt), 2)

def generate_compound_growth_comparison(
    present_value: float,
    monthly_payment: float,
    annual_rate: float,
    years: int
) -> Dict[str, Any]:
    """
    Generates a yearly timeline comparing cash deposits vs compound interest growth.
    """
    timeline: List[Dict[str, Any]] = []
    r = annual_rate / 12.0

    current_balance = float(present_value)
    total_contributed = float(present_value)

    timeline.append({
        "year": 0,
        "total_contributed": round(total_contributed, 2),
        "total_balance": round(current_balance, 2),
        "interest_earned": 0.0
    })

    for y in range(1, years + 1):
        for _ in range(12):
            if abs(r) > 1e-9:
                current_balance = current_balance * (1.0 + r) + monthly_payment
            else:
                current_balance += monthly_payment
            total_contributed += monthly_payment

        interest_earned = max(0.0, current_balance - total_contributed)
        timeline.append({
            "year": y,
            "total_contributed": round(total_contributed, 2),
            "total_balance": round(current_balance, 2),
            "interest_earned": round(interest_earned, 2)
        })

    final_balance = timeline[-1]["total_balance"]
    final_contributed = timeline[-1]["total_contributed"]
    total_interest = timeline[-1]["interest_earned"]

    return {
        "final_balance": final_balance,
        "total_contributed": final_contributed,
        "total_interest_earned": total_interest,
        "multiplier": round(final_balance / final_contributed, 2) if final_contributed > 0 else 1.0,
        "timeline": timeline
    }
