"""
Finnhub Market Data API Client.
Provides live stock quotes, company profiles, and financial news with caching and rate-limiting.

Resilience Guarantee:
- Free tier limit: 60 calls/minute.
- Automatic in-memory cache (TTL: 5 minutes).
- If API key is missing, network is down, or rate-limited (HTTP 429), seamlessly falls back
  to deterministic realistic market data and flags is_sample_data=True. Never crashes.
"""

import time
import httpx
from typing import Dict, Any, List, Optional
from app.config import settings

class FinnhubClient:
    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or settings.FINNHUB_API_KEY
        self.base_url = "https://finnhub.io/api/v1"
        self._cache: Dict[str, Dict[str, Any]] = {}
        self._call_timestamps: List[float] = []
        self._max_calls_per_minute = 55  # safety margin under 60

    def _is_rate_limited(self) -> bool:
        now = time.time()
        # Clean timestamps older than 60s
        self._call_timestamps = [t for t in self._call_timestamps if now - t < 60]
        return len(self._call_timestamps) >= self._max_calls_per_minute

    def _record_call(self):
        self._call_timestamps.append(time.time())

    def get_quote(self, symbol: str) -> Dict[str, Any]:
        """Fetches current price, daily change, and percent change for a ticker symbol."""
        cache_key = f"quote_{symbol.upper()}"
        now = time.time()

        if cache_key in self._cache:
            entry = self._cache[cache_key]
            if now - entry["timestamp"] < settings.FINNHUB_CACHE_TTL_SEC:
                return entry["data"]

        # If key is absent or rate limit reached, return realistic fallback
        if not self.api_key or self._is_rate_limited():
            fallback = self._get_fallback_quote(symbol)
            self._cache[cache_key] = {"data": fallback, "timestamp": now}
            return fallback

        try:
            self._record_call()
            with httpx.Client(timeout=4.0) as client:
                res = client.get(
                    f"{self.base_url}/quote",
                    params={"symbol": symbol.upper(), "token": self.api_key}
                )
                if res.status_code == 200:
                    data = res.json()
                    # c = current price, d = change, dp = percent change
                    if data.get("c", 0) > 0:
                        quote = {
                            "symbol": symbol.upper(),
                            "current_price": float(data["c"]),
                            "change": float(data.get("d", 0.0)),
                            "change_pct": float(data.get("dp", 0.0)),
                            "high_price": float(data.get("h", data["c"])),
                            "low_price": float(data.get("l", data["c"])),
                            "open_price": float(data.get("o", data["c"])),
                            "previous_close": float(data.get("pc", data["c"])),
                            "is_sample_data": False
                        }
                        self._cache[cache_key] = {"data": quote, "timestamp": now}
                        return quote
        except Exception as e:
            print(f"[FinnhubClient] Network error for {symbol}: {e}")

        # Fallback on any failure
        fallback = self._get_fallback_quote(symbol)
        self._cache[cache_key] = {"data": fallback, "timestamp": now}
        return fallback

    def get_market_news(self, category: str = "general") -> List[Dict[str, Any]]:
        """Fetches latest financial market news."""
        cache_key = f"news_{category}"
        now = time.time()

        if cache_key in self._cache:
            entry = self._cache[cache_key]
            if now - entry["timestamp"] < settings.FINNHUB_CACHE_TTL_SEC:
                return entry["data"]

        if not self.api_key or self._is_rate_limited():
            fallback = self._get_fallback_news()
            self._cache[cache_key] = {"data": fallback, "timestamp": now}
            return fallback

        try:
            self._record_call()
            with httpx.Client(timeout=4.0) as client:
                res = client.get(
                    f"{self.base_url}/news",
                    params={"category": category, "token": self.api_key}
                )
                if res.status_code == 200:
                    items = res.json()
                    formatted = [
                        {
                            "id": item.get("id"),
                            "headline": item.get("headline"),
                            "source": item.get("source"),
                            "url": item.get("url"),
                            "summary": item.get("summary", ""),
                            "datetime": item.get("datetime"),
                            "is_sample_data": False
                        }
                        for item in items[:6]
                    ]
                    self._cache[cache_key] = {"data": formatted, "timestamp": now}
                    return formatted
        except Exception as e:
            print(f"[FinnhubClient] News fetch error: {e}")

        fallback = self._get_fallback_news()
        self._cache[cache_key] = {"data": fallback, "timestamp": now}
        return fallback

    def _get_fallback_quote(self, symbol: str) -> Dict[str, Any]:
        """Reliable fallback data for common symbols."""
        baselines = {
            "VOO": {"price": 492.50, "change": 2.40, "pct": 0.49, "beta": 1.00},
            "AAPL": {"price": 189.80, "change": -0.85, "pct": -0.45, "beta": 1.25},
            "MSFT": {"price": 425.60, "change": 3.10, "pct": 0.73, "beta": 1.15},
            "BND": {"price": 73.15, "change": 0.12, "pct": 0.16, "beta": 0.15},
            "BTC": {"price": 64200.0, "change": 1250.0, "pct": 1.98, "beta": 2.10},
        }
        sym = symbol.upper()
        b = baselines.get(sym, {"price": 100.0, "change": 0.50, "pct": 0.50, "beta": 1.0})
        return {
            "symbol": sym,
            "current_price": b["price"],
            "change": b["change"],
            "change_pct": b["pct"],
            "high_price": b["price"] * 1.01,
            "low_price": b["price"] * 0.99,
            "open_price": b["price"] - b["change"],
            "previous_close": b["price"] - b["change"],
            "is_sample_data": True
        }

    def _get_fallback_news(self) -> List[Dict[str, Any]]:
        return [
            {
                "id": 101,
                "headline": "Federal Reserve Holds Rates Steady As Inflation Moderates",
                "source": "Bloomberg",
                "url": "#",
                "summary": "Fed Chair notes economic resilience and balance of risks as Treasury yields stabilize.",
                "datetime": int(time.time()),
                "is_sample_data": True
            },
            {
                "id": 102,
                "headline": "S&P 500 Extends Gains Powered by Enterprise Cloud and AI Demand",
                "source": "Reuters",
                "url": "#",
                "summary": "Tech sector rallies as corporate earnings beat analyst consensus across semiconductors and software.",
                "datetime": int(time.time()) - 3600,
                "is_sample_data": True
            },
            {
                "id": 103,
                "headline": "High-Yield Savings APYs Remain Elevated Over 4.5% Across Online Banks",
                "source": "Wall Street Journal",
                "url": "#",
                "summary": "Savers continue to benefit from competitive cash yields vs traditional brick-and-mortar accounts.",
                "datetime": int(time.time()) - 7200,
                "is_sample_data": True
            }
        ]

finnhub_client = FinnhubClient()
