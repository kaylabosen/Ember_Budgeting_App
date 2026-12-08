"""
Budgeting & Allocation Engine.
Pure mathematical functions for rollover budgets and zero-based income allocation.

Principles:
1. Rollover Budgeting:
   Unused budget carries forward to augment the next month's allowance.
   Overspending rolls forward as a deficit penalty to discourage continuous budget busting.
   Effective Budget = Base Limit + Rollover Balance

2. Zero-Based Budgeting (ZBB):
   Every dollar of projected monthly income is assigned a specific job before the month starts:
   Income - (Expenses + Debt Payoff + Savings Goals) = 0
"""

from typing import Dict, Any, List

def calculate_effective_budget(
    base_limit: float,
    rollover_enabled: bool,
    rollover_balance: float,
    current_spent: float
) -> Dict[str, Any]:
    """Calculates the effective monthly budget taking rollover into account."""
    effective_limit = base_limit + (rollover_balance if rollover_enabled else 0.0)
    # Ensure limit doesn't become strictly negative
    effective_limit = max(0.0, effective_limit)
    remaining = effective_limit - current_spent
    pct_used = round((current_spent / effective_limit) * 100, 1) if effective_limit > 0 else 0.0

    return {
        "base_limit": round(base_limit, 2),
        "rollover_balance": round(rollover_balance, 2) if rollover_enabled else 0.0,
        "effective_limit": round(effective_limit, 2),
        "current_spent": round(current_spent, 2),
        "remaining": round(remaining, 2),
        "pct_used": pct_used,
        "is_over_budget": remaining < 0
    }

def compute_zero_based_allocation(
    monthly_income: float,
    category_allocations: List[Dict[str, Any]],
    savings_allocation: float = 0.0,
    debt_allocation: float = 0.0
) -> Dict[str, Any]:
    """
    Computes zero-based budget distribution.
    Checks whether every dollar has been assigned a purpose (Difference == $0.00).
    """
    category_total = sum(float(c.get("amount", 0.0)) for c in category_allocations)
    total_assigned = category_total + savings_allocation + debt_allocation
    unallocated = round(monthly_income - total_assigned, 2)
    is_balanced = abs(unallocated) < 0.01

    percentages = {}
    if monthly_income > 0:
        for c in category_allocations:
            cat_name = c.get("category", "Other")
            percentages[cat_name] = round((float(c.get("amount", 0.0)) / monthly_income) * 100, 1)
        percentages["Savings & Investments"] = round((savings_allocation / monthly_income) * 100, 1)
        percentages["Debt Payoff"] = round((debt_allocation / monthly_income) * 100, 1)

    return {
        "monthly_income": round(monthly_income, 2),
        "total_assigned": round(total_assigned, 2),
        "unallocated_dollars": unallocated,
        "is_balanced": is_balanced,
        "category_total": round(category_total, 2),
        "savings_allocation": round(savings_allocation, 2),
        "debt_allocation": round(debt_allocation, 2),
        "allocation_percentages": percentages,
        "status_label": "Every dollar has a job! Balanced." if is_balanced else (
            f"${unallocated:.2f} left to assign" if unallocated > 0 else f"Over-allocated by ${abs(unallocated):.2f}"
        )
    }
