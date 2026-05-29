/**
 * US-008 — Calcul du multiplicateur de cote (7 paliers)
 * Niveau : TU — fonction pure computeOddsMultiplier
 *
 * Paliers :
 *   < 1.30        → ×0.8  (favori écrasant)
 *   1.30 – 1.60   → ×1.0  (léger favori)
 *   1.61 – 2.20   → ×1.3  (match équilibré)
 *   2.21 – 3.00   → ×1.6  (outsider)
 *   3.01 – 5.00   → ×2.0  (gros coup)
 *   > 5.00        → ×2.5  (miracle)
 *   nul prédit    → ×1.4  (indépendamment de la cote)
 */
import { computeOddsMultiplier } from '../compute-odds-multiplier';

describe('computeOddsMultiplier', () => {
  // ── Palier "Nul prédit" ── priorité sur les cotes
  it('returns ×1.4 when draw is predicted, regardless of odds value', () => {
    expect(true).toBe(false);
  });

  // ── Favori écrasant ──
  it('returns ×0.8 for odds = 1.10 (< 1.30)', () => {
    expect(true).toBe(false);
  });

  it('returns ×0.8 for odds = 1.29 (upper boundary of favori écrasant)', () => {
    expect(true).toBe(false);
  });

  // ── Léger favori ──
  it('returns ×1.0 for odds = 1.30 (lower boundary of léger favori)', () => {
    expect(true).toBe(false);
  });

  it('returns ×1.0 for odds = 1.60 (upper boundary of léger favori)', () => {
    expect(true).toBe(false);
  });

  // ── Match équilibré ──
  it('returns ×1.3 for odds = 1.61', () => {
    expect(true).toBe(false);
  });

  it('returns ×1.3 for odds = 2.20', () => {
    expect(true).toBe(false);
  });

  // ── Outsider ──
  it('returns ×1.6 for odds = 2.21', () => {
    expect(true).toBe(false);
  });

  it('returns ×1.6 for odds = 3.00', () => {
    expect(true).toBe(false);
  });

  // ── Gros coup ──
  it('returns ×2.0 for odds = 3.01', () => {
    expect(true).toBe(false);
  });

  it('returns ×2.0 for odds = 5.00', () => {
    expect(true).toBe(false);
  });

  // ── Miracle ──
  it('returns ×2.5 for odds = 5.01', () => {
    expect(true).toBe(false);
  });

  it('returns ×2.5 for odds = 10.00', () => {
    expect(true).toBe(false);
  });

  // ── Edge cases ──
  it('returns ×1.0 when odds is null or 0 (no odds available)', () => {
    expect(true).toBe(false);
  });
});
