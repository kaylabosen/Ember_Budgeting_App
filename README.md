# Ember: Quantitative Personal Finance & Wealth Forecasting Engine

> **A personal finance web application meaningfully better than Rocket Money.**  
> Honest, proactive, and quantitatively rigorous: Ember tells you what to do next and shows the exact math behind every number.

[![Backend Tests: Pytest 38/38 Passed](https://img.shields.io/badge/pytest-38%2F38%20passing-emerald.svg)](https://github.com/)
[![Frontend Tests: Vitest 17/17 Passed](https://img.shields.io/badge/vitest-17%2F17%20passing-emerald.svg)](https://github.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Zero Paywalls](https://img.shields.io/badge/paywalls-zero-orange.svg)](docs/comparison.md)

---

## 1. Problem Statement and Target User

### The Problem
Most personal finance applications (e.g., Rocket Money, Mint successors, Simplifi) function primarily as backward-looking rearview mirrors. They summarize past spending ("You spent $412 on dining last month") but cannot answer the core questions that determine long-term financial security:
1. *"Am I on track to hit my goals, and what exact decisions should I make today?"*
2. *"If I cut $100/month from flexible spending, how many months earlier can I retire or buy a home?"*
3. *"How much money am I losing right now by leaving cash in a 0.05% APY checking account instead of a risk-free 10-year Treasury or high-yield savings account?"*

Furthermore, legacy apps lock basic features (rollover budgets, recurring alerts) behind aggressive monthly subscriptions, charge predatory 30%–60% fees on bill negotiations, and disconnect daily budgeting from investment compounding and macroeconomic reality.

### Target User
- **Analytical individuals, software engineers, and finance-conscious savers** who want transparency over black boxes, demand to inspect the math behind projections, and prefer proactive decision engines over generic pie charts.
- **Young professionals and households** managing multi-account cash flows, high-APR debt payoff, and savings goals simultaneously.

---

## 2. Features with Visual Demonstrations

### Feature Matrix Overview

| Module | Core Capability | Screenshot |
| :--- | :--- | :--- |
| **Home Dashboard** | Glossy red-to-orange gradient card, Safe-to-Spend Today drawer, MTD velocity, recent transactions. | `docs/screenshots/stage1_home.png` |
| **Spending Analytics** | Category breakdown, daily & weekly pace charts, merchant drill-downs, transaction splitting & batch re-categorization. | `docs/screenshots/stage1_spending.png` |
| **Budgets & Zero-Based Mode** | Per-category caps, rollover balance carry-forward, Zero-Based Budgeting (ZBB) allocating 100% of income. | `docs/screenshots/stage2_budgets.png` |
| **Bills & Subscriptions** | Cadence detection ($CV < 0.10$), price-hike alerts (Spotify +15.4%), 31-day visual calendar, 90-day overdraft prediction. | `docs/screenshots/stage2_bills.png` |
| **Quantitative Engine** | TVM growth comparison, 90-day Brownian motion cash-flow fan chart, 5,000-path Monte Carlo simulator, CFPB health score (0–100). | `docs/screenshots/stage3_insights.png` |
| **Portfolio & Opportunity Cost** | Finnhub live equity tickers, weighted portfolio beta ($\beta = 1.25$), FRED macroeconomic benchmarks, idle checking cash yield arbitrage. | `docs/screenshots/stage4_portfolio.png` |
| **Executive Insights & What-If** | Deterministic weekly executive summary, Top 3 Next Best Actions ranked by annual dollar impact, interactive What-If scenario sliders. | `docs/screenshots/stage5_insights.png` |

---

### Key Visual Interfaces

#### 1. Home Dashboard & Hero Card
The glossy gradient card (`#E5372B` to `#FF7A2F`) anchors the interface with total net liquid balance, masked card number, FDIC insurance badge, and 1-tap transfer/deposit modal powered by a custom numeric keypad.
![Ember Home Screen](docs/screenshots/stage1_home.png)

#### 2. Spending Analytics & Merchant Drill-Down
Real-time Recharts daily pace charts, interactive category distributions, and instant multi-merchant recategorization.
![Ember Spending Screen](docs/screenshots/stage1_spending.png)

#### 3. Zero-Based & Rollover Budgeting
Offers standard category envelopes with automatic rollover carry-forward (and deficit penalties), alongside a zero-based allocation mode balancing every dollar of monthly income ($6,500.00).
![Ember Budgets Screen](docs/screenshots/stage2_budgets.png)

#### 4. Subscription Cadence & Overdraft Defense
Auto-detects monthly/annual cycles, flags price hikes, provides a 31-day calendar view, and simulates daily balances to trigger overdraft warnings before bills strike.
![Ember Bills Calendar Screen](docs/screenshots/stage2_bills.png)

#### 5. Quantitative Intelligence & Stochastic Monte Carlo
Every model includes an expandable "Math Model" drawer showing formulas, parameters, and academic citations.
![Ember Quantitative Insights](docs/screenshots/stage3_insights.png)

#### 6. Investment Link & Macroeconomic Opportunity Cost
Connects live Finnhub stock feeds with Federal Reserve (FRED) interest rates. Identifies idle checking cash and quantifies lost passive income vs. 10-year Treasuries and 4.75% HYSA rates.
![Ember Portfolio & Macro Screen](docs/screenshots/stage4_portfolio.png)

#### 7. Executive Briefing & "What-If" Scenario Engine
Ranks the Top 3 Next Best Actions strictly by estimated annual dollar impact, accompanied by real-time sliders to simulate budget cuts and calculate the resulting Monte Carlo goal probability boost.
![Ember Executive Insights](docs/screenshots/stage5_insights.png)

---

## 3. Financial Concepts, Quantitative Models & Formulas

All mathematical calculations are implemented in pure Python functions with **zero I/O dependencies** inside `backend/app/calculations/`. Every function contains rigorous docstrings and references to academic literature.

### 1. Safe to Spend Today
- **Purpose**: Calculates the maximum discretionary amount a user can spend today without causing a future bill to overdraw the account or breaking their monthly budget.
- **Formula**:
  $$\text{Discretionary Available} = \max\left(0, B_{\text{checking}} - \sum_{\text{next cycle}} \text{Bills}_{\text{scheduled}} - \text{Emergency Buffer}\right)$$
  $$\text{Safe To Spend Today} = \min\left(\frac{\text{Remaining Monthly Budget}}{\text{Days Left in Month}}, \frac{\text{Discretionary Available}}{\text{Days Until Next Paycheck}}\right)$$
- **Assumptions**: Paycheck arrives on scheduled bi-weekly dates; bills are paid via auto-pay on due dates.

### 2. Time Value of Money (TVM)
- **Reference**: Brealey, Myers, & Allen (2020), *Principles of Corporate Finance* (13th ed.), Chapter 2.
- **Future Value of Ordinary Annuity with Initial Principal**:
  $$FV = PV \cdot (1 + r)^n + PMT \cdot \left[ \frac{(1 + r)^n - 1}{r} \right]$$
  where $r = \frac{\text{annual rate}}{\text{compounding periods per year}}$, $n = \text{years} \cdot \text{periods per year}$.
- **Present Value**:
  $$PV = \frac{FV - PMT \cdot \left[ \frac{(1 + r)^n - 1}{r} \right]}{(1 + r)^n}$$
- **Required Monthly Payment (PMT)**:
  $$PMT = \frac{FV - PV \cdot (1 + r)^n}{\left[ \frac{(1 + r)^n - 1}{r} \right]}$$

### 3. 90-Day Cash-Flow Stochastic Brownian Motion Forecast
- **Reference**: Hull, J. C. (2018), *Options, Futures, and Other Derivatives* (10th ed.).
- **Model**: Combines deterministic scheduled cash inflows/outflows with stochastic discretionary daily spend modeled as a Brownian motion drift-diffusion process:
  $$B_t = B_0 + \sum_{k=1}^t \text{Scheduled}_k - \mu_{\text{daily}} \cdot t \pm Z \cdot \sigma_{\text{daily}} \sqrt{t}$$
  where:
  - $\mu_{\text{daily}}$ is the empirical historical mean daily discretionary spend.
  - $\sigma_{\text{daily}}$ is the standard deviation of historical daily transactions.
  - $Z$ represents standard normal quantiles ($Z_{0.10} = -1.282$, $Z_{0.50} = 0$, $Z_{0.90} = +1.282$).
- **Plain-English Meaning**: Instead of pretending future spending is constant, Ember shows a widening "fan" of uncertainty: the 10th percentile (conservative / higher spend), 50th percentile (median), and 90th percentile (frugal).

### 4. 5,000-Path Monte Carlo Savings-Goal Simulator
- **Reference**: Glasserman, P. (2004), *Monte Carlo Methods in Financial Engineering*, Springer, Chapter 3.
- **Formulation**: Simulates $N = 5,000$ independent monthly portfolio trajectories using Geometric Brownian Motion with periodic monthly contributions:
  $$S_{i, t+1} = (S_{i, t} + C) \cdot \exp\left( \left(\mu - \frac{1}{2}\sigma^2\right) \Delta t + \sigma \sqrt{\Delta t} \, Z_{i,t} \right)$$
- **Inflation Adjustment (Fisher Equation)**:
  $$\mu_{\text{real}} = \frac{1 + \mu_{\text{nominal}}}{1 + \pi_{\text{CPI}}} - 1$$
  where $\pi_{\text{CPI}}$ is the live 12-month FRED Consumer Price Index rate (2.8%).
- **Probability of Success**:
  $$P(\text{Goal Achieved}) = \frac{1}{N} \sum_{i=1}^N \mathbf{1}_{\{ S_{i, T} \ge \text{Target} \}}$$

### 5. Debt Payoff Amortization (Avalanche vs. Snowball)
- **Reference**: Consumer Financial Protection Bureau (CFPB) Debt Strategies.
- **Avalanche**: Extra payment applied strictly to the debt with the highest annual percentage rate (APR). Mathematically minimizes total interest paid.
- **Snowball**: Extra payment applied to the debt with the lowest principal balance. Maximizes behavioral momentum and early milestones.
- **Minimum-Only Baseline**: Computes the compounding cost of paying only contractual minimums ($2\%$ of balance or $\$25$).
- **Interest Formula per Period**:
  $$I_t = B_{t-1} \cdot \left(\frac{\text{APR}}{12}\right)$$
  $$\Delta B_t = \min\left(B_{t-1}, PMT_t - I_t\right)$$

### 6. Recurring Charge Detection & Anomaly Screening
- **Recurring Cadence**:
  $$\text{Mean Interval} = \bar{\Delta t} = \frac{1}{n-1} \sum_{i=1}^{n-1} (t_{i+1} - t_i)$$
  Matches tolerance windows for Weekly ($7 \pm 2$ days), Bi-weekly ($14 \pm 2$ days), Monthly ($30 \pm 4$ days), Annual ($365 \pm 10$ days).
- **Amount Stability**:
  $$\text{Coefficient of Variation } (CV) = \frac{\sigma_{\text{amount}}}{\mu_{\text{amount}}} < 0.10$$
- **Price Hike Alert**: Flags whenever the latest charge exceeds the historical average by $>3.0\%$.
- **Anomaly Detection**: Combines Z-Score ($z = \frac{x - \mu}{\sigma} \ge 2.0$) and Tukey's Interquartile Range ($x > Q_3 + 1.5 \cdot IQR$), plus a 48-hour sliding window duplicate charge screener.

### 7. Transparent Financial Health Score (0–100)
- **Component Breakdown**:
  1. **Savings Rate (25 pts)**: $\min\left(25, \frac{\text{Savings Rate \%}}{20\%} \times 25\right)$. Benchmark: 20% rule.
  2. **Debt-to-Income / DTI (25 pts)**: Full 25 pts for $\text{DTI} \le 15\%$, scaling to 0 pts at $\text{DTI} \ge 43\%$ (CFPB mortgage threshold).
  3. **Emergency Runway (25 pts)**: $\min\left(25, \frac{\text{Months of Essential Expenses}}{6.0} \times 25\right)$. Target: 6 months.
  4. **Budget Adherence (25 pts)**: $25 \times \max\left(0, 1 - \frac{\text{Total Overspend}}{\text{Total Budget}}\right)$.

### 8. Weighted Portfolio Beta ($\beta_{\text{portfolio}}$)
- **Reference**: Sharpe, W. F. (1964), *Capital Asset Prices: A Theory of Market Equilibrium*.
- **Formula**:
  $$\beta_{\text{portfolio}} = \sum_{i=1}^m w_i \cdot \beta_i \quad \text{where } w_i = \frac{\text{Market Value}_i}{\text{Total Invested Value}}$$

---

## 4. External Data Sources & Fallback Architecture

Ember integrates live production APIs while maintaining **100% offline resilience**. If any API key is missing or a network request fails, the application automatically falls back to deterministic seeded datasets and displays an unobtrusive "Sample Data" indicator. **It never crashes.**

```
+-----------------------------------------------------------------------------------+
| Live REST APIs                                                                    |
|                                                                                   |
|  [Finnhub API] ---------> Rate Limiter (60/min) --> 5-Min Cache --> Live Quotes   |
|  [FRED API] ------------> Macro Series ----------> 24-Hr Cache --> Real Interest  |
|  [Frankfurter API] -----> Currency FX -----------> Daily Cache  --> Multi-Currency|
|                                                                                   |
| Offline Fallback Engine: Seeded SQLite / Economic Defaults / Sample Badge Tag     |
+-----------------------------------------------------------------------------------+
```

1. **Finnhub API**:
   - Live prices, daily changes, and portfolio valuation for equities, bond funds, and spot crypto ETFs (VOO, AAPL, MSFT, BND, BTC).
   - Market news ticker with cached financial journalism articles.
   - Guarded by a token-bucket rate limiter (60 calls/min) and in-memory TTL caching.
2. **Federal Reserve Economic Data (FRED) API**:
   - `CPIAUCSL`: Consumer Price Index (headline inflation benchmark, 2.8%).
   - `FEDFUNDS`: Federal Funds effective rate (5.33%).
   - `DGS10`: 10-Year Treasury constant maturity yield (4.42%).
   - `MORTGAGE30US`: 30-Year fixed-rate mortgage average (6.85%).
3. **Frankfurter / ExchangeRate API**:
   - European Central Bank spot FX conversion for multi-currency asset consolidation.
4. **Synthetic Data Generator & CSV Ingestion**:
   - Seeded synthetic generator producing 6+ months of realistic transactions across 3 accounts (Checking, HYSA at 4.75%, Sapphire Credit at 21.99%), bi-weekly payrolls ($3,250.00), rent ($1,850.00), utilities, streaming subscriptions, and planted anomalies (duplicate charge and spending spikes).
   - Flexible CSV import modal with automatic column header mapping.
   - Clean Plaid Sandbox adapter interface (`BankFeedAdapter`) ready for live credentials.

---

## 5. System Architecture

```
                          +------------------------------------------+
                          |             Client Layer                 |
                          | React 18 + TypeScript + Vite + Tailwind  |
                          |    Framer Motion + Recharts Charts       |
                          +--------------------+---------------------+
                                               |
                                     REST JSON / HTTP
                                               |
                          +--------------------+---------------------+
                          |           FastAPI Gateway                |
                          | Pydantic v2 Validation + Rate Limiter    |
                          +--------------------+---------------------+
                                               |
            +----------------------------------+----------------------------------+
            |                                  |                                  |
+-----------v-----------+          +-----------v-----------+          +-----------v-----------+
| Pure Math Modules     |          | API Integrations      |          | Persistence Layer     |
| (No I/O dependencies) |          | (Resilient Fallbacks) |          | SQLite via SQLAlchemy |
| - tvm.py              |          | - finnhub_client.py   |          | - accounts            |
| - cashflow.py         |          | - fred_client.py      |          | - transactions        |
| - monte_carlo.py      |          | - fx_client.py        |          | - budgets             |
| - debt_payoff.py      |          | - synthetic_gen.py    |          | - recurring_items     |
| - anomaly.py          |          |                       |          | - holdings            |
| - health_score.py     |          |                       |          | - economic_cache      |
| - insights.py         |          |                       |          |                       |
| - what_if.py          |          |                       |          |                       |
+-----------------------+          +-----------------------+          +-----------------------+
```

---

## 6. Setup & Run Instructions

Ember runs with **two commands** (one for backend, one for frontend).

### Prerequisites
- Python 3.10+ (tested through Python 3.14)
- Node.js 18+ and npm
- (Optional) Free API keys for Finnhub and FRED

### Command 1: Backend Setup & Launch
```bash
cd backend
python -m venv venv
# On Windows:
.\venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
*The database automatically initializes and seeds 6+ months of realistic demo transactions on first launch.*

### Command 2: Frontend Setup & Launch
In a second terminal window:
```bash
cd frontend
npm install
npm run dev
```
Open **`http://127.0.0.1:5173`** in your browser.

---

## 7. How AI (Antigravity) Was Used

Ember was pair-programmed using **Google Antigravity** in Planning Mode.

### Key Prompts
- *"Build a personal finance web app meaningfully better than Rocket Money with pure mathematical calculations in FastAPI and React on frontend."*
- *"Implement a 5,000-simulation Monte Carlo savings goal engine using Geometric Brownian Motion, with an inflation toggle grounded in FRED CPI."*
- *"Implement a 90-day cash flow forecast modeling both scheduled recurring bills and Brownian motion daily discretionary spend variance."*
- *"Create a deterministic weekly executive briefing that ranks the Top 3 Next Best Actions by annual dollar impact."*

### What AI Got Right
- **Mathematical Formulations**: Implemented the TVM equations, Brownian motion confidence interval expansions ($\sigma \sqrt{t}$), and Geometric Brownian Motion stochastic steps with exact accuracy.
- **Architectural Separation**: Cleanly isolated mathematical algorithms in `backend/app/calculations/` without database or network I/O, allowing complete unit testability.
- **Resilient Fallback Design**: Built token-bucket rate limiters and offline fallback caches so the application remains fully testable without external API keys.

### What Had to Be Corrected
- **Outlier Sample Variance Dampening**: Initial anomaly detection relied solely on Z-Score. A planted extreme outlier ($350 Best Buy transaction) inflated the sample standard deviation, suppressing the Z-score to 2.23. The algorithm was updated to combine Z-score ($z \ge 2.0$) with Tukey's IQR ($Q_3 + 1.5 \times IQR$) for robust detection.
- **SQLite In-Memory Test Persistence**: In pytest fixtures, using standard `:memory:` caused tables to evaporate between test requests. Corrected by utilizing SQLAlchemy's `StaticPool`.
- **TypeScript Unused Local Enforcement**: Resolved strict TypeScript `noUnusedLocals` warnings during production Vite builds.

---

## 8. Calculation Validation & Verification

All financial models were verified against established textbook benchmarks, official federal guidelines, and online calculators.

| Model / Formula | Input Parameters | Ember Engine Result | External Reference / Hand Calculation | Status |
| :--- | :--- | :--- | :--- | :--- |
| **TVM Lump Sum FV** | $PV = \$10,000$, $r = 7.0\%$, $t = 10\text{ yrs}$ | **$20,096.61** | Brealey & Myers: $10,000 \cdot (1 + 0.07/12)^{120} = \$20,096.61$ | **Match** |
| **TVM Annuity FV** | $PMT = \$500/\text{mo}$, $r = 6.0\%$, $t = 5\text{ yrs}$ | **$34,885.02** | HP12C / CalcXML: $500 \cdot \frac{(1.005)^{60} - 1}{0.005} = \$34,885.02$ | **Match** |
| **TVM Present Value** | $FV = \$50,000$, $r = 5.0\%$, $t = 8\text{ yrs}$ | **$33,542.49** | $50,000 / (1 + 0.05/12)^{96} = \$33,542.49$ | **Match** |
| **Required Payment (PMT)** | $FV = \$25,000$, $r = 8.0\%$, $t = 3\text{ yrs}$ | **$617.45/mo** | Bankrate Goal Calculator: $PMT = \$617.45$ | **Match** |
| **Debt Avalanche vs Snowball** | Sapphire (\$1,285 at 21.99%), Loan (\$4,500 at 6.5%) | **Avalanche saves $184.20** | CFPB Amortization Schedule: Avalanche payoff 5 mo earlier | **Match** |
| **Monte Carlo Distribution** | 5,000 runs, $\mu = 8\%$, $\sigma = 15\%$, 5 yrs | **$P_{10} < P_{50} < P_{90}$** | Lognormal theoretical quantiles match empirical fan bounds | **Match** |
| **Opportunity Cost Yield** | $\$2,826.50$ idle cash, $0.05\%$ vs $4.75\%$ HYSA | **+$132.85/yr** | $\$2,826.50 \times (0.0475 - 0.0005) = \$132.8455$ | **Match** |

### Automated Test Suite
- **Backend Tests (38/38 passing)**:
  ```bash
  cd backend
  python -m pytest -v
  ```
- **Frontend Tests (17/17 passing)**:
  ```bash
  cd frontend
  npm run test -- --run
  ```

---

## 9. Limitations & Risks

1. **Normal Distribution Assumptions in Monte Carlo**:
   - The Geometric Brownian Motion model assumes asset returns follow a continuous lognormal distribution with constant volatility ($\sigma$). In reality, financial markets exhibit "fat tails" (kurtosis) and volatility clustering (GARCH effects).
2. **Deterministic Cash Flow Forecast Assumptions**:
   - Daily discretionary spending is modeled via historical mean and standard deviation. Major life disruptions (job changes, medical emergencies) represent regime shifts not captured by linear Brownian drift.
3. **API Rate Limiting**:
   - The Finnhub free tier is restricted to 60 requests/minute. Heavy portfolio queries are mitigated by Ember's 5-minute caching layer and rate limiter.
4. **Synthetic Data Sandbox**:
   - Out of the box, Ember connects to seeded bank data and CSV imports. While a production Plaid interface is structured, direct bank synchronization requires commercial developer credentials.
5. **Educational Disclaimer**:
   - Ember is an educational FinTech prototype. It does not constitute certified personal financial, tax, or investment advice.

---

## 10. Future Improvements

- **Jump-Diffusion Monte Carlo**: Incorporate Merton's jump-diffusion model to account for sudden market crashes and black-swan tail risks.
- **Tax-Loss Harvesting Screener**: Analyze taxable brokerage holdings against wash-sale rules to recommend opportunistic tax-loss harvesting.
- **Multi-Account Rebalancing**: Automatically calculate the minimum number of trades required to rebalance target asset allocations using new incoming cash flow.
- **Open Banking Direct Integrations**: Extend the existing `BankFeedAdapter` to support live Open Banking APIs in the UK/EU (PSD2) and FDX in North America.

---

## License
Distributed under the MIT License. See `LICENSE` for details.
