import { describe, it, expect } from 'vitest';

export function calculateSimpleFutureValue(pv: number, pmt: number, rMonthly: number, nMonths: number): number {
  if (rMonthly === 0) return pv + pmt * nMonths;
  const principalFV = pv * Math.pow(1 + rMonthly, nMonths);
  const annuityFV = pmt * ((Math.pow(1 + rMonthly, nMonths) - 1) / rMonthly);
  return Number((principalFV + annuityFV).toFixed(2));
}

export function evaluateDebtSavings(minInterest: number, avalancheInterest: number): number {
  return Math.max(0, Number((minInterest - avalancheInterest).toFixed(2)));
}

describe('Stage 3 Quantitative Frontend Formulas', () => {
  it('computes future value annuity accurately', () => {
    // $100/mo at 6% (0.5%/mo) for 60 months = $6,977.00
    const fv = calculateSimpleFutureValue(0, 100, 0.005, 60);
    expect(fv).toBe(6977.00);
  });

  it('calculates interest saved by avalanche correctly', () => {
    const saved = evaluateDebtSavings(4200.50, 1450.20);
    expect(saved).toBe(2750.30);
  });
});
