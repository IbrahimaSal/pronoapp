/**
 * US-008 — Évaluateurs BASE basketball (near_score, margin_range, correct_ot)
 *           et tennis (correct_sets_ratio, correct_tiebreak)
 * Niveau : TU — fonctions pures, zéro DB (assertions écrites en US-112)
 */
import { NearScoreEvaluator } from '../near-score.evaluator';
import { MarginRangeEvaluator } from '../margin-range.evaluator';
import { CorrectOtEvaluator } from '../correct-ot.evaluator';
import { CorrectSetsRatioEvaluator } from '../correct-sets-ratio.evaluator';
import { CorrectTiebreakEvaluator } from '../correct-tiebreak.evaluator';
import { ScoringContext } from '../evaluator.interface';

const POINTS = 25;

function ctx(
  prediction: Record<string, any>,
  result: Record<string, any>,
  sport: string,
): ScoringContext {
  return { prediction, result, odds: null, sportSlug: sport };
}
const score = (homeScore: number, awayScore: number) => ({ homeScore, awayScore });

// ─── NearScoreEvaluator ───────────────────────────────────────────────────────

describe('NearScoreEvaluator (basketball ±3)', () => {
  const ev = new NearScoreEvaluator();
  const config = { delta: 3 };

  it('earns when both scores are within ±3 (exact match)', () => {
    expect(ev.evaluate(ctx(score(100, 95), score(100, 95), 'basketball'), POINTS, config).earned).toBe(true);
  });

  it('earns when both scores are exactly ±3 away', () => {
    expect(ev.evaluate(ctx(score(103, 92), score(100, 95), 'basketball'), POINTS, config).earned).toBe(true);
  });

  it('does not earn when home score is off by more than 3', () => {
    expect(ev.evaluate(ctx(score(104, 95), score(100, 95), 'basketball'), POINTS, config)).toEqual({ earned: false, points: 0 });
  });

  it('does not earn when away score is off by more than 3', () => {
    expect(ev.evaluate(ctx(score(100, 91), score(100, 95), 'basketball'), POINTS, config).earned).toBe(false);
  });

  it('does not earn for non-basketball sport', () => {
    expect(ev.evaluate(ctx(score(2, 1), score(2, 1), 'football'), POINTS, config)).toEqual({ earned: false, points: 0 });
  });

  it('returns configuredPoints when earned', () => {
    expect(ev.evaluate(ctx(score(98, 96), score(100, 95), 'basketball'), POINTS, config).points).toBe(POINTS);
  });
});

// ─── MarginRangeEvaluator ─────────────────────────────────────────────────────

describe('MarginRangeEvaluator (basketball ±10 pts margin)', () => {
  const ev = new MarginRangeEvaluator();
  const config = { range: 10 };

  it('earns when predicted margin is within ±10 of actual margin', () => {
    // pred: 110-90 (margin +20), actual: 105-95 (margin +10) → |+20 - +10| = 10 → earned
    expect(ev.evaluate(ctx(score(110, 90), score(105, 95), 'basketball'), POINTS, config)).toEqual({ earned: true, points: POINTS });
  });

  it('earns when predicted margin exactly equals actual margin', () => {
    expect(ev.evaluate(ctx(score(90, 80), score(110, 100), 'basketball'), POINTS, config).earned).toBe(true);
  });

  it('does not earn when |predictedMargin - actualMargin| > 10', () => {
    expect(ev.evaluate(ctx(score(120, 90), score(105, 95), 'basketball'), POINTS, config).earned).toBe(false);
  });

  it('handles sign change correctly (home vs away win margin)', () => {
    // pred +5 (domicile), réel −5 (extérieur) : écart de 10 → obtenu ; réel −6 : écart de 11 → manqué.
    expect(ev.evaluate(ctx(score(100, 95), score(95, 100), 'basketball'), POINTS, config).earned).toBe(true);
    expect(ev.evaluate(ctx(score(100, 95), score(94, 100), 'basketball'), POINTS, config).earned).toBe(false);
  });

  it('does not earn for non-basketball sport', () => {
    expect(ev.evaluate(ctx(score(1, 0), score(1, 0), 'football'), POINTS, config)).toEqual({ earned: false, points: 0 });
  });
});

// ─── CorrectOtEvaluator ───────────────────────────────────────────────────────

describe('CorrectOtEvaluator (basketball overtime)', () => {
  const ev = new CorrectOtEvaluator();

  it('earns when prediction.overtime=true and result has overtime', () => {
    expect(ev.evaluate(ctx({ overtime: true }, { hasOt: true }, 'basketball'), POINTS)).toEqual({ earned: true, points: POINTS });
  });

  it('earns when prediction.overtime=false and result has no overtime', () => {
    expect(ev.evaluate(ctx({ overtime: false }, { hasOt: false }, 'basketball'), POINTS).earned).toBe(true);
    expect(ev.evaluate(ctx({ overtime: false }, {}, 'basketball'), POINTS).earned).toBe(true);
  });

  it('does not earn when prediction.overtime=true but no overtime in result', () => {
    expect(ev.evaluate(ctx({ overtime: true }, { hasOt: false }, 'basketball'), POINTS).earned).toBe(false);
  });

  it('does not earn when prediction.overtime=false but result has overtime', () => {
    expect(ev.evaluate(ctx({ overtime: false }, { hasOt: true }, 'basketball'), POINTS).earned).toBe(false);
  });

  it('does not earn when overtime field absent from prediction', () => {
    expect(ev.evaluate(ctx({}, { hasOt: true }, 'basketball'), POINTS)).toEqual({ earned: false, points: 0 });
  });
});

// ─── CorrectSetsRatioEvaluator ────────────────────────────────────────────────

describe('CorrectSetsRatioEvaluator (tennis)', () => {
  const ev = new CorrectSetsRatioEvaluator();
  const set = (home: number, away: number) => ({ home, away });

  it('earns when predicted 2-0 sets ratio matches actual 2-0', () => {
    // pred: sets [{home:6,away:3},{home:6,away:2}] → home wins 2-0
    // result: totalSetsWon {home:2, away:0}
    const prediction = { sets: [set(6, 3), set(6, 2)] };
    expect(ev.evaluate(ctx(prediction, { totalSetsWon: { home: 2, away: 0 } }, 'tennis'), POINTS)).toEqual({ earned: true, points: POINTS });
  });

  it('earns when predicted 2-1 sets ratio matches actual 2-1', () => {
    const prediction = { sets: [set(6, 4), set(3, 6), set(7, 5)] };
    expect(ev.evaluate(ctx(prediction, { totalSetsWon: { home: 2, away: 1 } }, 'tennis'), POINTS).earned).toBe(true);
  });

  it('does not earn when ratio is wrong (predicted 2-0 but actual 2-1)', () => {
    const prediction = { sets: [set(6, 3), set(6, 2)] };
    expect(ev.evaluate(ctx(prediction, { totalSetsWon: { home: 2, away: 1 } }, 'tennis'), POINTS).earned).toBe(false);
  });

  it('does not earn for non-tennis sport', () => {
    const prediction = { sets: [set(6, 3), set(6, 2)] };
    expect(ev.evaluate(ctx(prediction, { totalSetsWon: { home: 2, away: 0 } }, 'basketball'), POINTS)).toEqual({ earned: false, points: 0 });
  });

  it('does not earn when no sets in prediction', () => {
    expect(ev.evaluate(ctx({ winner: 'home' }, { totalSetsWon: { home: 2, away: 0 } }, 'tennis'), POINTS)).toEqual({ earned: false, points: 0 });
  });
});

// ─── CorrectTiebreakEvaluator ─────────────────────────────────────────────────

describe('CorrectTiebreakEvaluator (tennis)', () => {
  const ev = new CorrectTiebreakEvaluator();
  const set = (home: number, away: number) => ({ home, away });

  it('earns when prediction.tiebreak=true and a set ended 7-6', () => {
    // result.sets contains {home:7, away:6}
    expect(ev.evaluate(ctx({ tiebreak: true }, { sets: [set(6, 4), set(7, 6)] }, 'tennis'), POINTS)).toEqual({ earned: true, points: POINTS });
  });

  it('earns when prediction.tiebreak=true and a set ended 6-7', () => {
    expect(ev.evaluate(ctx({ tiebreak: true }, { sets: [set(6, 7), set(6, 3), set(6, 2)] }, 'tennis'), POINTS).earned).toBe(true);
  });

  it('earns when prediction.tiebreak=false and no set is a tiebreak', () => {
    expect(ev.evaluate(ctx({ tiebreak: false }, { sets: [set(6, 4), set(7, 5)] }, 'tennis'), POINTS).earned).toBe(true);
  });

  it('does not earn when prediction.tiebreak=true but no tiebreak in result', () => {
    expect(ev.evaluate(ctx({ tiebreak: true }, { sets: [set(6, 4), set(7, 5)] }, 'tennis'), POINTS).earned).toBe(false);
  });

  it('does not earn when prediction.tiebreak=false but a tiebreak occurred', () => {
    expect(ev.evaluate(ctx({ tiebreak: false }, { sets: [set(7, 6), set(6, 4)] }, 'tennis'), POINTS).earned).toBe(false);
  });

  it('does not earn when tiebreak field absent from prediction', () => {
    expect(ev.evaluate(ctx({}, { sets: [set(7, 6)] }, 'tennis'), POINTS)).toEqual({ earned: false, points: 0 });
  });
});
