import { describe, it, expect } from 'vitest';

describe('Stage 4: Portfolio & Opportunity Cost Logic', () => {
  it('computes opportunity cost lost interest correctly', () => {
    const idleCash = 2826.50;
    const checkingApy = 0.05 / 100;
    const hysaApy = 4.75 / 100;

    const lostAnnual = idleCash * (hysaApy - checkingApy);
    expect(Number(lostAnnual.toFixed(2))).toBe(132.85);
  });

  it('calculates weighted portfolio beta accurately', () => {
    const holdings = [
      { market_value: 15760.0, beta: 1.0 },
      { market_value: 5314.4, beta: 1.25 },
      { market_value: 6809.6, beta: 1.15 },
      { market_value: 3291.75, beta: 0.15 },
      { market_value: 9630.0, beta: 2.10 },
    ];
    const totalMarketValue = holdings.reduce((s, h) => s + h.market_value, 0);
    const weightedBetaSum = holdings.reduce((s, h) => s + h.market_value * h.beta, 0);
    const portfolioBeta = weightedBetaSum / totalMarketValue;

    expect(Number(portfolioBeta.toFixed(2))).toBe(1.25);
  });

  it('determines asset allocation percentages summing to 100%', () => {
    const allocations = [
      { asset_class: 'Equities', amount: 27884.0 },
      { asset_class: 'Cash', amount: 23276.5 },
      { asset_class: 'Crypto', amount: 9630.0 },
      { asset_class: 'Fixed Income', amount: 3291.75 },
    ];
    const total = allocations.reduce((s, a) => s + a.amount, 0);
    const pcts = allocations.map(a => Number(((a.amount / total) * 100).toFixed(1)));
    const sumPcts = pcts.reduce((s, p) => s + p, 0);

    // Sum should be within rounding tolerance of 100%
    expect(sumPcts).toBeGreaterThanOrEqual(99.8);
    expect(sumPcts).toBeLessThanOrEqual(100.2);
  });
});
