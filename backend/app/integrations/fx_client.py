"""
Frankfurter Foreign Exchange (FX) Rates Client.
Public open API for spot currency conversion (ECB reference rates).
"""

import time
import httpx
from typing import Dict, Any

class FXClient:
    def __init__(self):
        self.base_url = "https://api.frankfurter.app/latest"
        self._cache: Dict[str, Any] = {}
        self._last_fetch = 0.0
        self._ttl = 3600  # 1 hour

    def get_rates(self, base: str = "USD") -> Dict[str, float]:
        """Fetches spot conversion rates for major currencies against base."""
        now = time.time()
        if self._cache and (now - self._last_fetch < self._ttl):
            return self._cache

        try:
            with httpx.Client(timeout=4.0) as client:
                res = client.get(self.base_url, params={"from": base})
                if res.status_code == 200:
                    rates = res.json().get("rates", {})
                    rates[base] = 1.0
                    self._cache = rates
                    self._last_fetch = now
                    return rates
        except Exception as e:
            print(f"[FXClient] Network error: {e}")

        # Fallback rates
        fallback = {
            "USD": 1.0,
            "EUR": 0.92,
            "GBP": 0.79,
            "CAD": 1.36,
            "JPY": 154.20,
            "CHF": 0.88,
            "AUD": 1.52,
        }
        self._cache = fallback
        self._last_fetch = now
        return fallback

    def convert(self, amount: float, from_curr: str, to_curr: str = "USD") -> float:
        """Converts currency amount from one currency to another."""
        if from_curr == to_curr:
            return float(amount)
        rates = self.get_rates(base="USD")
        
        # from_curr -> USD
        from_rate = rates.get(from_curr.upper(), 1.0)
        to_rate = rates.get(to_curr.upper(), 1.0)

        usd_amt = amount / from_rate if from_rate > 0 else amount
        converted = usd_amt * to_rate
        return round(float(converted), 2)

fx_client = FXClient()
