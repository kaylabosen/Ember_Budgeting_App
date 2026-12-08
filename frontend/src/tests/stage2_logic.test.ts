import { describe, it, expect } from 'vitest';

export function calculateEffectiveLimit(base: number, rolloverEnabled: boolean, rollover: number): number {
  return Math.max(0, base + (rolloverEnabled ? rollover : 0));
}

export function isZeroBasedBalanced(income: number, expenses: number, savings: number, debt: number): boolean {
  const unassigned = Math.round((income - (expenses + savings + debt)) * 100) / 100;
  return Math.abs(unassigned) < 0.01;
}

export function getDaysAwayLabel(days: number): string {
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  if (days < 0) return `${Math.abs(days)}d overdue`;
  return `Due in ${days}d`;
}

describe('Stage 2 Budgets and Bills Frontend Logic', () => {
  it('augments budget limit with positive rollover', () => {
    expect(calculateEffectiveLimit(400, true, 45)).toBe(445);
  });

  it('penalizes budget limit with negative deficit rollover', () => {
    expect(calculateEffectiveLimit(400, true, -50)).toBe(350);
  });

  it('ignores rollover when disabled', () => {
    expect(calculateEffectiveLimit(400, false, 80)).toBe(400);
  });

  it('validates zero-based balanced allocation', () => {
    // $6,500 income = $4,900 expenses + $1,200 savings + $400 debt
    expect(isZeroBasedBalanced(6500, 4900, 1200, 400)).toBe(true);
    // Unbalanced
    expect(isZeroBasedBalanced(6500, 4900, 1000, 400)).toBe(false);
  });

  it('formats bill days away labels correctly', () => {
    expect(getDaysAwayLabel(0)).toBe('Due today');
    expect(getDaysAwayLabel(1)).toBe('Due tomorrow');
    expect(getDaysAwayLabel(5)).toBe('Due in 5d');
  });
});
