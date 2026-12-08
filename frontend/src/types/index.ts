export type TabType = 'home' | 'spending' | 'budgets' | 'bills' | 'portfolio' | 'insights';

export interface Account {
  id: number;
  name: string;
  type: 'checking' | 'savings' | 'credit' | 'loan' | 'investment';
  balance: number;
  masked_number: string;
  institution: string;
  apy: number;
  apr: number;
  credit_limit?: number;
}

export interface Transaction {
  id: number;
  date: string;
  amount: number;
  merchant: string;
  category: string;
  account_id: number;
  pending?: boolean;
  is_recurring?: boolean;
  confidence?: number;
  is_anomaly?: boolean;
  anomaly_reason?: string;
  notes?: string;
  tags?: string[];
}

export interface UpcomingBill {
  id: number;
  merchant: string;
  category: string;
  amount: number;
  next_date: string;
  days_away: number;
  price_hike_detected: boolean;
  last_amount: number;
  auto_pay: boolean;
}

export interface GoalSummary {
  id: number;
  title: string;
  target: number;
  current: number;
  pct: number;
}

export interface DashboardSummary {
  total_balance: number;
  total_cash: number;
  total_debt: number;
  safe_to_spend_today: number;
  days_to_next_inflow: number;
  mtd_spending: number;
  monthly_budget: number;
  budget_used_pct: number;
  accounts: Account[];
  upcoming_bills: UpcomingBill[];
  recent_transactions: Transaction[];
  goals: GoalSummary[];
  is_sample_data: boolean;
}

export interface CategoryBreakdownItem {
  category: string;
  spent: number;
  percentage: number;
  budget_limit: number;
  budget_used_pct: number;
  transaction_count: number;
}

export interface DailySpendPoint {
  date: string;
  day: string;
  amount: number;
}

export interface WeeklySpendPoint {
  week: string;
  label: string;
  amount: number;
}

export interface MerchantDrilldownItem {
  merchant: string;
  category: string;
  total_spent: number;
  transaction_count: number;
  avg_transaction: number;
}

export interface SpendingAnalytics {
  this_month_total: number;
  last_month_comparable_total: number;
  mom_diff: number;
  mom_pct: number;
  is_spending_higher: boolean;
  category_breakdown: CategoryBreakdownItem[];
  daily_chart: DailySpendPoint[];
  weekly_chart: WeeklySpendPoint[];
  merchant_drilldown: MerchantDrilldownItem[];
}

// Stage 2: Budgets & Bills
export interface BudgetItem {
  id: number;
  category: string;
  base_limit: number;
  rollover_amount: number;
  is_rollover_enabled: boolean;
  is_zero_based: boolean;
  effective_limit: number;
  current_spent: number;
  remaining: number;
  pct_used: number;
  is_over_budget: boolean;
}

export interface ZeroBasedAllocation {
  monthly_income: number;
  total_assigned: number;
  unallocated_dollars: number;
  is_balanced: boolean;
  category_total: number;
  savings_allocation: number;
  debt_allocation: number;
  allocation_percentages: Record<string, number>;
  status_label: string;
}

export interface BudgetsSummary {
  total_budgeted: number;
  total_spent: number;
  total_remaining: number;
  items: BudgetItem[];
  zero_based: ZeroBasedAllocation;
}

export interface BillItem {
  id: number;
  merchant: string;
  category: string;
  amount: number;
  interval_days: number;
  next_date: string;
  days_away: number;
  confidence: number;
  status: 'active' | 'paused' | 'canceled';
  auto_pay: boolean;
  price_hike_detected: boolean;
  last_amount: number;
  previous_amount: number;
}

export interface PriceHike {
  id: number;
  merchant: string;
  current_amount: number;
  previous_amount: number;
  difference: number;
}

export interface LowBalanceAlert {
  overdraft_risk: boolean;
  is_negative: boolean;
  min_projected_balance: number;
  days_to_paycheck: number;
  alert_date?: string;
  triggering_bill?: string;
  recommended_transfer: number;
}

export interface BillsSummary {
  monthly_total: number;
  annual_total: number;
  total_active_count: number;
  items: BillItem[];
  price_hikes: PriceHike[];
  low_balance_alert: LowBalanceAlert;
  calendar_by_day: Record<number, {
    id: number;
    merchant: string;
    amount: number;
    category: string;
    next_date: string;
    price_hike: boolean;
  }[]>;
}

// Stage 3: Quantitative
export interface CashFlowTimelinePoint {
  day: number;
  date: string;
  label: string;
  median_balance: number;
  p10_conservative: number;
  p90_optimistic: number;
  net_scheduled: number;
  events_count: number;
}

export interface CashFlowForecast {
  initial_balance: number;
  end_projected_balance: number;
  min_median_balance: number;
  mean_daily_discretionary: number;
  daily_volatility: number;
  overdraft_risk_detected: boolean;
  first_risk_day?: {
    day: number;
    date: string;
    projected_balance: number;
    conservative_p10: number;
    triggering_events: string[];
  };
  timeline: CashFlowTimelinePoint[];
}

export interface MonteCarloFanPoint {
  month: number;
  year: number;
  label: string;
  p10_conservative: number;
  p50_median: number;
  p90_optimistic: number;
  target: number;
}

export interface MonteCarloResult {
  target_amount: number;
  current_amount: number;
  monthly_contribution: number;
  years: number;
  simulations_count: number;
  is_inflation_adjusted: boolean;
  effective_real_return_pct: number;
  success_probability_pct: number;
  is_on_track: boolean;
  p10_final: number;
  p50_final: number;
  p90_final: number;
  fan_chart: MonteCarloFanPoint[];
}

export interface DebtPayoffComparison {
  avalanche: {
    total_interest: number;
    payoff_months: number;
    interest_saved: number;
    debts_payoff_order: string[];
  };
  snowball: {
    total_interest: number;
    payoff_months: number;
    interest_saved: number;
    debts_payoff_order: string[];
  };
  minimum_only: {
    total_interest: number;
    payoff_months: number;
  };
  interest_saved_avalanche: number;
  interest_saved_snowball: number;
  months_saved_avalanche: number;
  comparison_timeline: {
    month: number;
    label: string;
    avalanche_balance: number;
    snowball_balance: number;
    minimum_only_balance: number;
  }[];
}

export interface FinancialHealthScore {
  score: number;
  tier: string;
  tier_color: string;
  pillars: {
    savings_rate: { score: number; max: number; value_pct: number; label: string };
    debt_to_income: { score: number; max: number; value_pct: number; label: string };
    emergency_runway: { score: number; max: number; months: number; label: string };
    budget_adherence: { score: number; max: number; adherence_pct: number; label: string };
  };
  runway_analysis: {
    liquid_cash: number;
    monthly_essential_expenses: number;
    runway_months: number;
    recommended_target_months: number;
    target_amount: number;
    funding_gap: number;
    is_fully_funded: boolean;
    status_description: string;
  };
}

export interface TVMGrowthResult {
  future_value: number;
  comparison: {
    final_balance: number;
    total_contributed: number;
    total_interest_earned: number;
    multiplier: number;
    timeline: {
      year: number;
      total_contributed: number;
      total_balance: number;
      interest_earned: number;
    }[];
  };
}

// Stage 4: Portfolio & Live Market Data
export interface HoldingItem {
  id: number;
  symbol: string;
  name: string;
  shares: number;
  avg_cost: number;
  current_price: number;
  market_value: number;
  daily_change: number;
  daily_change_pct: number;
  gain_loss: number;
  gain_loss_pct: number;
  asset_class: string;
  sector: string;
  beta: number;
}

export interface AssetAllocationItem {
  asset_class: string;
  amount: number;
  percentage: number;
}

export interface OpportunityCostInsight {
  idle_cash: number;
  checking_apy: number;
  treasury_10y_yield: number;
  hysa_yield: number;
  lost_interest_annual: number;
  lost_vs_treasury_annual: number;
  plain_english_insight: string;
}

export interface MarketNewsItem {
  id: number;
  headline: string;
  source: string;
  url: string;
  summary: string;
  datetime: number;
  is_sample_data: boolean;
}

export interface PortfolioSummary {
  net_worth: number;
  total_investments: number;
  total_cost_basis: number;
  unrealized_gain: number;
  unrealized_gain_pct: number;
  total_cash: number;
  total_debt: number;
  weighted_beta: number;
  portfolio_risk_profile: string;
  holdings: HoldingItem[];
  asset_allocation: AssetAllocationItem[];
  net_worth_trend: { month: string; net_worth: number }[];
  opportunity_cost: OpportunityCostInsight;
  macro_benchmarks: {
    cpi_inflation_pct: number;
    fed_funds_rate_pct: number;
    treasury_10y_yield_pct: number;
    mortgage_30y_rate_pct: number;
    hysa_competitive_rate_pct: number;
    is_sample_data: boolean;
  };
  market_news: MarketNewsItem[];
  is_sample_data: boolean;
}
