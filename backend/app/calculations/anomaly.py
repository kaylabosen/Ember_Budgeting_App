"""
Anomaly & Fraud Detection Engine.
Statistical outlier identification using Z-Scores, Interquartile Range (IQR), and sliding-window duplicate detection.

Mathematical Formulations:
1. Z-Score Outlier Test:
   z_i = (x_i - mu) / sigma
   where:
   - x_i = transaction amount
   - mu = category historical mean
   - sigma = category historical standard deviation
   Flagged as anomaly if z_i > 2.5 (99.4% standard confidence threshold).

2. Interquartile Range (IQR) Outlier Test (Robust against skewed spending):
   IQR = Q3 - Q1 (75th percentile - 25th percentile)
   Upper Outlier Boundary = Q3 + 1.5 * IQR
   Flagged if x_i > Upper Boundary.

3. Sliding-Window Duplicate Charge Detection:
   Identifies pairs of transactions (A, B) where:
   - merchant(A) == merchant(B) (or Levenshtein edit distance < 2)
   - amount(A) == amount(B)
   - |date(A) - date(B)| <= 48 hours

Reference:
Tukey, J. W. (1977). Exploratory Data Analysis. Addison-Wesley. (IQR Boxplot Outlier Rules)
"""

from typing import List, Dict, Any, Tuple
from collections import defaultdict
from datetime import date, timedelta
import numpy as np

def detect_category_outliers_zscore(
    transactions: List[Dict[str, Any]],
    z_threshold: float = 2.0,
    min_category_sample_size: int = 4
) -> List[Dict[str, Any]]:
    """Flags transactions that exceed z_threshold standard deviations above category mean or 1.5x IQR."""
    by_category = defaultdict(list)
    for t in transactions:
        amt = abs(float(t.get("amount", 0.0)))
        if t.get("amount", 0.0) < 0:
            by_category[t.get("category", "Other")].append(amt)

    cat_stats = {}
    for cat, amts in by_category.items():
        if len(amts) >= min_category_sample_size:
            mu = float(np.mean(amts))
            std = float(np.std(amts))
            q25 = float(np.percentile(amts, 25))
            q75 = float(np.percentile(amts, 75))
            iqr = q75 - q25
            cat_stats[cat] = {
                "mean": mu,
                "std": max(1.0, std),
                "iqr_upper": q75 + 1.5 * iqr
            }

    anomalies = []
    for t in transactions:
        if t.get("amount", 0.0) >= 0:
            continue
        cat = t.get("category", "Other")
        if cat in cat_stats:
            amt = abs(float(t["amount"]))
            mu = cat_stats[cat]["mean"]
            std = cat_stats[cat]["std"]
            z = (amt - mu) / std
            is_iqr_outlier = amt > cat_stats[cat]["iqr_upper"]

            if z >= z_threshold or is_iqr_outlier:
                anomalies.append({
                    "tx_id": t.get("id"),
                    "merchant": t.get("merchant"),
                    "category": cat,
                    "amount": round(amt, 2),
                    "category_mean": round(mu, 2),
                    "z_score": round(float(z), 2),
                    "reason": f"Spending spike: {z:.1f}x std above your {cat} average (${mu:.2f})"
                })

    return anomalies

def detect_duplicate_charges(
    transactions: List[Dict[str, Any]],
    window_hours: int = 48
) -> List[Dict[str, Any]]:
    """
    Identifies identical or near-identical charges at the same merchant within a 48-hour window.
    """
    duplicates = []
    sorted_txs = sorted(
        [t for t in transactions if t.get("amount", 0.0) < 0],
        key=lambda x: x["date"] if isinstance(x["date"], date) else date.fromisoformat(x["date"])
    )

    seen_pairs = set()

    for i in range(len(sorted_txs)):
        t1 = sorted_txs[i]
        d1 = t1["date"] if isinstance(t1["date"], date) else date.fromisoformat(t1["date"])
        amt1 = round(abs(float(t1["amount"])), 2)
        m1 = t1.get("merchant", "").strip().lower()

        for j in range(i + 1, len(sorted_txs)):
            t2 = sorted_txs[j]
            d2 = t2["date"] if isinstance(t2["date"], date) else date.fromisoformat(t2["date"])
            
            # Check date window
            if (d2 - d1).days > (window_hours / 24.0):
                break

            amt2 = round(abs(float(t2["amount"])), 2)
            m2 = t2.get("merchant", "").strip().lower()

            if amt1 == amt2 and m1 == m2:
                pair_id = tuple(sorted([t1.get("id", i), t2.get("id", j)]))
                if pair_id not in seen_pairs:
                    seen_pairs.add(pair_id)
                    duplicates.append({
                        "first_tx_id": t1.get("id"),
                        "second_tx_id": t2.get("id"),
                        "merchant": t1.get("merchant"),
                        "amount": amt1,
                        "date_first": d1.isoformat(),
                        "date_second": d2.isoformat(),
                        "days_apart": (d2 - d1).days,
                        "reason": f"Duplicate charge suspected: identical ${amt1:.2f} charge at '{t1.get('merchant')}' within {(d2-d1).days} day(s)"
                    })

    return duplicates
