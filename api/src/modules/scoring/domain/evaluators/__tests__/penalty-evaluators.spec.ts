/**
 * US-008 — Évaluateurs PENALTY : exact_opposite (−15), wrong_5_goals (−10)
 * Niveau : TU — fonctions pures, zéro DB
 */
import { ExactOppositeEvaluator } from '../exact-opposite.evaluator';
import { Wrong5GoalsEvaluator } from '../wrong-5-goals.evaluator';
import { ScoringContext } from '../evaluator.interface';

function footballCtx(
  prediction: Record<string, any>,
  result: Record<string, any>,
): ScoringContext {
  return { prediction, result, odds: null, sportSlug: 'football' };
}

// ─── ExactOppositeEvaluator ───────────────────────────────────────────────────

describe('ExactOppositeEvaluator (penalty: score inversé)', () => {
  const ev = new ExactOppositeEvaluator();

  it('applies penalty when home/away scores are exactly swapped (2-0 vs 0-2)', () => {
    const c = footballCtx({ homeScore: 2, awayScore: 0 }, { homeScore: 0, awayScore: 2 });
    const r = ev.evaluate(c, -15);
    expect(r.earned).toBe(true);
    expect(r.points).toBe(-15);
  });

  it('applies penalty for symmetric swap (1-0 vs 0-1)', () => {
    expect(true).toBe(false);
  });

  it('does not apply when scores are wrong but not exactly swapped (2-1 vs 0-2)', () => {
    expect(true).toBe(false);
  });

  it('does not apply when prediction matches result exactly (correct prediction)', () => {
    expect(true).toBe(false);
  });

  it('does not apply when result is a draw (0-0 vs 0-0 is correct, not swapped)', () => {
    expect(true).toBe(false);
  });

  it('does not apply for non-football sports', () => {
    const c: ScoringContext = {
      prediction: { winner: 'home', sets: [{ home: 6, away: 3 }, { home: 6, away: 4 }] },
      result: { winner: 'away', totalSetsWon: { home: 0, away: 2 } },
      odds: null,
      sportSlug: 'tennis',
    };
    const r = ev.evaluate(c, -15);
    expect(r.earned).toBe(false);
  });
});

// ─── Wrong5GoalsEvaluator ─────────────────────────────────────────────────────

describe('Wrong5GoalsEvaluator (penalty: mauvais vainqueur + écart ≥ 5 buts)', () => {
  const ev = new Wrong5GoalsEvaluator();

  it('applies penalty when wrong winner AND result margin is exactly 5', () => {
    // pred: home wins 2-1, actual: away wins 5-0 → margin=5, wrong winner
    const c = footballCtx({ homeScore: 2, awayScore: 1 }, { homeScore: 0, awayScore: 5 });
    const r = ev.evaluate(c, -10);
    expect(r.earned).toBe(true);
    expect(r.points).toBe(-10);
  });

  it('applies penalty when margin is 6 (> 5)', () => {
    expect(true).toBe(false);
  });

  it('does not apply when winner is correct, even with large margin', () => {
    // pred: home wins, actual: home wins 6-0 → correct winner, no penalty
    expect(true).toBe(false);
  });

  it('does not apply when wrong winner but margin is only 4', () => {
    expect(true).toBe(false);
  });

  it('does not apply when margin is 5 but result is a draw (impossible physically, but guard)', () => {
    expect(true).toBe(false);
  });
});
