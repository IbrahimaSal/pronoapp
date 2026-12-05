import { computeOddsMultiplier } from '../compute-odds-multiplier';

// US-112 : paliers du multiplicateur de cotes (computeOddsMultiplier), bornes comprises.
describe('computeOddsMultiplier', () => {
  // ── Palier "Nul prédit" ── priorité sur les cotes
  it('returns ×1.4 when draw is predicted, regardless of odds value', () => {
    expect(computeOddsMultiplier(1.1, true)).toBe(1.4);
    expect(computeOddsMultiplier(8, true)).toBe(1.4);
    expect(computeOddsMultiplier(null, true)).toBe(1.4);
  });

  // ── Favori écrasant ──
  it('returns ×0.8 for odds = 1.10 (< 1.30)', () => {
    expect(computeOddsMultiplier(1.1, false)).toBe(0.8);
  });

  it('returns ×0.8 for odds = 1.29 (upper boundary of favori écrasant)', () => {
    expect(computeOddsMultiplier(1.29, false)).toBe(0.8);
  });

  // ── Léger favori ──
  it('returns ×1.0 for odds = 1.30 (lower boundary of léger favori)', () => {
    expect(computeOddsMultiplier(1.3, false)).toBe(1.0);
  });

  it('returns ×1.0 for odds = 1.60 (upper boundary of léger favori)', () => {
    expect(computeOddsMultiplier(1.6, false)).toBe(1.0);
  });

  // ── Match équilibré ──
  it('returns ×1.3 for odds = 1.61', () => {
    expect(computeOddsMultiplier(1.61, false)).toBe(1.3);
  });

  it('returns ×1.3 for odds = 2.20', () => {
    expect(computeOddsMultiplier(2.2, false)).toBe(1.3);
  });

  // ── Outsider ──
  it('returns ×1.6 for odds = 2.21', () => {
    expect(computeOddsMultiplier(2.21, false)).toBe(1.6);
  });

  it('returns ×1.6 for odds = 3.00', () => {
    expect(computeOddsMultiplier(3, false)).toBe(1.6);
  });

  // ── Gros coup ──
  it('returns ×2.0 for odds = 3.01', () => {
    expect(computeOddsMultiplier(3.01, false)).toBe(2.0);
  });

  it('returns ×2.0 for odds = 5.00', () => {
    expect(computeOddsMultiplier(5, false)).toBe(2.0);
  });

  // ── Miracle ──
  it('returns ×2.5 for odds = 5.01', () => {
    expect(computeOddsMultiplier(5.01, false)).toBe(2.5);
  });

  it('returns ×2.5 for odds = 10.00', () => {
    expect(computeOddsMultiplier(10, false)).toBe(2.5);
  });

  // ── Edge cases ──
  it('returns ×1.0 when odds is null or 0 (no odds available)', () => {
    expect(computeOddsMultiplier(null, false)).toBe(1.0);
    expect(computeOddsMultiplier(undefined, false)).toBe(1.0);
    expect(computeOddsMultiplier(0, false)).toBe(1.0);
  });
});
