/**
 * US-008 — Évaluateurs PENALTY : exact_opposite (−15), wrong_5_goals (−10)
 * Niveau : TU — fonctions pures, zéro DB (assertions écrites en US-112)
 */
import { ExactOppositeEvaluator } from '../exact-opposite.evaluator';
import { Wrong5GoalsEvaluator } from '../wrong-5-goals.evaluator';
import { ScoringContext } from '../evaluator.interface';

// Une pénalité « s'applique » quand l'évaluateur la déclare obtenue : le pipeline retranche ses points.
const POINTS = 15;

function footballCtx(prediction: Record<string, any>, result: Record<string, any>): ScoringContext {
  return { prediction, result, odds: null, sportSlug: 'football' };
}
const score = (homeScore: number, awayScore: number) => ({ homeScore, awayScore });

// ─── ExactOppositeEvaluator ───────────────────────────────────────────────────

describe('ExactOppositeEvaluator (penalty: score inversé)', () => {
  const ev = new ExactOppositeEvaluator();

  it('applies penalty when home/away scores are exactly swapped (2-0 vs 0-2)', () => {
    expect(ev.evaluate(footballCtx(score(2, 0), score(0, 2)), POINTS)).toEqual({ earned: true, points: POINTS });
  });

  it('applies penalty for symmetric swap (1-0 vs 0-1)', () => {
    expect(ev.evaluate(footballCtx(score(1, 0), score(0, 1)), POINTS).earned).toBe(true);
  });

  it('does not apply when scores are wrong but not exactly swapped (2-1 vs 0-2)', () => {
    expect(ev.evaluate(footballCtx(score(2, 1), score(0, 2)), POINTS)).toEqual({ earned: false, points: 0 });
  });

  it('does not apply when prediction matches result exactly (correct prediction)', () => {
    expect(ev.evaluate(footballCtx(score(2, 1), score(2, 1)), POINTS).earned).toBe(false);
  });

  it('does not apply when result is a draw (0-0 vs 0-0 is correct, not swapped)', () => {
    expect(ev.evaluate(footballCtx(score(0, 0), score(0, 0)), POINTS).earned).toBe(false);
    expect(ev.evaluate(footballCtx(score(1, 1), score(1, 1)), POINTS).earned).toBe(false);
  });

  it('does not apply for non-football sports', () => {
    const ctx: ScoringContext = { prediction: score(2, 0), result: score(0, 2), odds: null, sportSlug: 'basketball' };
    expect(ev.evaluate(ctx, POINTS)).toEqual({ earned: false, points: 0 });
  });
});

// ─── Wrong5GoalsEvaluator ─────────────────────────────────────────────────────

describe('Wrong5GoalsEvaluator (penalty: mauvais vainqueur + écart ≥ 5 buts)', () => {
  const ev = new Wrong5GoalsEvaluator();

  it('applies penalty when wrong winner AND result margin is exactly 5', () => {
    // pred: home wins 2-1, actual: away wins 5-0 → margin=5, wrong winner
    expect(ev.evaluate(footballCtx(score(2, 1), score(0, 5)), POINTS)).toEqual({ earned: true, points: POINTS });
  });

  it('applies penalty when margin is 6 (> 5)', () => {
    expect(ev.evaluate(footballCtx(score(2, 1), score(0, 6)), POINTS).earned).toBe(true);
  });

  it('does not apply when winner is correct, even with large margin', () => {
    // pred: home wins, actual: home wins 6-0 → correct winner, no penalty
    expect(ev.evaluate(footballCtx(score(1, 0), score(6, 0)), POINTS)).toEqual({ earned: false, points: 0 });
  });

  it('does not apply when wrong winner but margin is only 4', () => {
    expect(ev.evaluate(footballCtx(score(2, 1), score(0, 4)), POINTS).earned).toBe(false);
  });

  it('does not apply when margin is 5 but result is a draw (impossible physically, but guard)', () => {
    // Un nul a un écart de 0 : la condition d'écart ne peut pas être remplie.
    expect(ev.evaluate(footballCtx(score(5, 0), score(3, 3)), POINTS).earned).toBe(false);
  });
});
