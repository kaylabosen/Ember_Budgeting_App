import {
  DashboardSummary,
  SpendingAnalytics,
  Transaction,
  BudgetsSummary,
  BillsSummary,
  CashFlowForecast,
  MonteCarloResult,
  DebtPayoffComparison,
  FinancialHealthScore,
  TVMGrowthResult,
  PortfolioSummary,
} from '../types';

const API_BASE = '/api';

export async function fetchDashboard(): Promise<DashboardSummary> {
  const res = await fetch(`${API_BASE}/dashboard`);
  if (!res.ok) throw new Error('Failed to load dashboard data');
  return res.json();
}

export async function fetchSpendingAnalytics(): Promise<SpendingAnalytics> {
  const res = await fetch(`${API_BASE}/spending/analytics`);
  if (!res.ok) throw new Error('Failed to load spending analytics');
  return res.json();
}

export async function fetchTransactions(params: {
  search?: string;
  category?: string;
  account_id?: number;
  is_anomaly?: boolean;
  limit?: number;
  offset?: number;
} = {}): Promise<{
  total: number;
  offset: number;
  limit: number;
  categories: string[];
  items: Transaction[];
}> {
  const query = new URLSearchParams();
  if (params.search) query.append('search', params.search);
  if (params.category) query.append('category', params.category);
  if (params.account_id) query.append('account_id', params.account_id.toString());
  if (params.is_anomaly !== undefined) query.append('is_anomaly', params.is_anomaly.toString());
  if (params.limit) query.append('limit', params.limit.toString());
  if (params.offset) query.append('offset', params.offset.toString());

  const res = await fetch(`${API_BASE}/transactions?${query.toString()}`);
  if (!res.ok) throw new Error('Failed to load transactions');
  return res.json();
}

export async function recategorizeTransaction(
  txId: number,
  category: string,
  applyToAll: boolean
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/transactions/${txId}/recategorize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ category, apply_to_all_matching_merchants: applyToAll }),
  });
  if (!res.ok) throw new Error('Failed to recategorize transaction');
  return res.json();
}

export async function splitTransaction(
  txId: number,
  splits: { category: string; amount: number; notes?: string }[]
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/transactions/${txId}/split`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ splits }),
  });
  if (!res.ok) throw new Error('Failed to split transaction');
  return res.json();
}

export async function reseedDatabase(): Promise<void> {
  const res = await fetch(`${API_BASE}/seed`, { method: 'POST' });
  if (!res.ok) throw new Error('Failed to reseed database');
}

export async function resetAllData(): Promise<void> {
  const res = await fetch(`${API_BASE}/data/reset`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete data');
}

// Stage 2: Budgets API
export async function fetchBudgets(): Promise<BudgetsSummary> {
  const res = await fetch(`${API_BASE}/budgets`);
  if (!res.ok) throw new Error('Failed to load budgets');
  return res.json();
}

export async function updateBudget(
  id: number,
  data: { monthly_limit: number; is_rollover_enabled?: boolean; is_zero_based?: boolean }
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/budgets/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update budget');
  return res.json();
}

export async function createBudget(
  category: string,
  monthly_limit: number,
  is_rollover_enabled: boolean = false
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/budgets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ category, monthly_limit, is_rollover_enabled }),
  });
  if (!res.ok) throw new Error('Failed to create budget');
  return res.json();
}

// Stage 2: Bills & Subscriptions API
export async function fetchBills(): Promise<BillsSummary> {
  const res = await fetch(`${API_BASE}/bills`);
  if (!res.ok) throw new Error('Failed to load bills');
  return res.json();
}

export async function triggerRecurringDetection(): Promise<{
  success: boolean;
  detected_count: number;
  message: string;
}> {
  const res = await fetch(`${API_BASE}/bills/detect`, { method: 'POST' });
  if (!res.ok) throw new Error('Failed to detect recurring items');
  return res.json();
}

export async function updateBillStatus(
  billId: number,
  status: 'active' | 'paused' | 'canceled'
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/bills/${billId}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error('Failed to update bill status');
  return res.json();
}

export async function importCSV(data: {
  account_id: number;
  date_col: string;
  merchant_col: string;
  amount_col: string;
  category_col?: string;
  csv_text: string;
}): Promise<{
  success: boolean;
  imported_count: number;
  error_count: number;
  errors: string[];
  message: string;
}> {
  const res = await fetch(`${API_BASE}/import/csv`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to import CSV');
  return res.json();
}

// Stage 3: Quantitative Analysis APIs
export async function fetchCashFlowForecast(days: number = 90): Promise<CashFlowForecast> {
  const res = await fetch(`${API_BASE}/quantitative/cashflow?days=${days}`);
  if (!res.ok) throw new Error('Failed to load cash flow forecast');
  return res.json();
}

export async function runMonteCarloSimulation(params: {
  target_amount: number;
  current_amount: number;
  monthly_contribution: number;
  years: number;
  expected_return: number;
  volatility: number;
  is_inflation_adjusted: boolean;
}): Promise<MonteCarloResult> {
  const res = await fetch(`${API_BASE}/quantitative/monte-carlo`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error('Failed to run Monte Carlo simulation');
  return res.json();
}

export async function fetchDebtPayoff(extraPayment: number = 250): Promise<{
  debts: any[];
  extra_payment: number;
  strategies: DebtPayoffComparison;
}> {
  const res = await fetch(`${API_BASE}/quantitative/debt-payoff?extra_payment=${extraPayment}`);
  if (!res.ok) throw new Error('Failed to load debt payoff analysis');
  return res.json();
}

export async function fetchFinancialHealthScore(): Promise<FinancialHealthScore> {
  const res = await fetch(`${API_BASE}/quantitative/health-score`);
  if (!res.ok) throw new Error('Failed to load financial health score');
  return res.json();
}

export async function fetchTVMGrowth(params: {
  present_value: number;
  monthly_payment: number;
  annual_rate: number;
  years: number;
}): Promise<TVMGrowthResult> {
  const res = await fetch(`${API_BASE}/quantitative/tvm/growth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error('Failed to calculate compound growth');
  return res.json();
}

// Stage 4: Portfolio & Market Data API
export async function fetchPortfolio(): Promise<PortfolioSummary> {
  const res = await fetch(`${API_BASE}/portfolio`);
  if (!res.ok) throw new Error('Failed to load portfolio and market data');
  return res.json();
}
