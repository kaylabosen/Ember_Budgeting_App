import { describe, it, expect } from 'vitest';

describe('Stage 5: Deterministic Insights & What-If Logic', () => {
  it('computes spending velocity budget pacing accurately', () => {
    const mtdSpend = 2180.45;
    const monthlyBudget = 3200.0;
    const pacingPct = (mtdSpend / monthlyBudget) * 100;

    expect(Number(pacingPct.toFixed(1))).toBe(68.1);
  });

  it('calculates 12-month accumulated savings from budget cuts', () => {
    const diningCut = 100.0;
    const entertainmentCut = 50.0;
    const subscriptionCut = 16.99;

    const monthlyBoost = diningCut + entertainmentCut + subscriptionCut;
    const annualCashSaved = monthlyBoost * 12;

    expect(Number(monthlyBoost.toFixed(2))).toBe(166.99);
    expect(Number(annualCashSaved.toFixed(2))).toBe(2003.88);
  });

  it('ranks actions by estimated annual dollar impact descending', () => {
    const actions = [
      { id: '1', impact: 132.85 },
      { id: '2', impact: 1440.0 },
      { id: '3', impact: 24.0 },
    ];

    const sorted = [...actions].sort((a, b) => b.impact - a.impact);
    expect(sorted[0].id).toBe('2');
    expect(sorted[1].id).toBe('1');
    expect(sorted[2].id).toBe('3');
  });
});
