import { describe, it, expect } from 'vitest';

export function formatCurrency(amount: number, hideBalances: boolean): string {
  if (hideBalances) return '••••••••';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(amount);
}

export function calculateDailySafeToSpend(
  checkingBalance: number,
  upcomingBills14d: number,
  buffer: number,
  daysToPaycheck: number
): number {
  const pool = Math.max(0, checkingBalance - upcomingBills14d - buffer);
  return Number((pool / Math.max(1, daysToPaycheck)).toFixed(2));
}

describe('Ember Client Logic and Formatters', () => {
  it('masks amounts when privacy toggle is enabled', () => {
    expect(formatCurrency(12450.5, true)).toBe('••••••••');
  });

  it('formats positive currency correctly', () => {
    expect(formatCurrency(12450.5, false)).toBe('$12,450.50');
  });

  it('calculates safe to spend today correctly with safety buffer', () => {
    // Checking $4,800, upcoming bills $2,000, buffer $200, 14 days to payday
    // Disposable pool = 4800 - 2000 - 200 = 2600. 2600 / 14 = 185.71
    const safe = calculateDailySafeToSpend(4800, 2000, 200, 14);
    expect(safe).toBe(185.71);
  });

  it('prevents negative safe to spend pool when bills exceed checking', () => {
    const safe = calculateDailySafeToSpend(1000, 1500, 200, 7);
    expect(safe).toBe(0.0);
  });
});
