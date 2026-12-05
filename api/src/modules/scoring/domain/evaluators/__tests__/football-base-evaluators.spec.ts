/**
 * US-008 — Évaluateurs BASE football : btts, over/under, vainqueur et score exact à la mi-temps
 * Niveau : TU — fonctions pures, zéro DB (assertions écrites en US-112)
 */
import { BttsEvaluator } from '../btts.evaluator';
import { OverXGoalsEvaluator } from '../over-x-goals.evaluator';
import { UnderXGoalsEvaluator } from '../under-x-goals.evaluator';
import { CorrectHtWinnerEvaluator } from '../correct-ht-winner.evaluator';
import { ExactHtScoreEvaluator } from '../exact-ht-score.evaluator';
import { ScoringContext } from '../evaluator.interface';

const POINTS = 20;
const THRESHOLD = { threshold: 2 };

function footballCtx(prediction: Record<string, any>, result: Record<string, any>): ScoringContext {
  return { prediction, result, odds: null, sportSlug: 'football' };
}

// ─── BTTS ────────────────────────────────────────────────────────────────────

describe('BttsEvaluator', () => {
  const ev = new BttsEvaluator();

  it('earns when btts=true and both teams scored', () => {
    expect(ev.evaluate(footballCtx({ btts: true }, { homeScore: 2, awayScore: 1 }), POINTS).earned).toBe(true);
  });

  it('earns when btts=false and a team did not score', () => {
    expect(ev.evaluate(footballCtx({ btts: false }, { homeScore: 3, awayScore: 0 }), POINTS).earned).toBe(true);
  });

  it('does not earn when btts=true but only one team scored', () => {
    expect(ev.evaluate(footballCtx({ btts: true }, { homeScore: 1, awayScore: 0 }), POINTS).earned).toBe(false);
  });

  it('does not earn when btts=false but both teams scored', () => {
    expect(ev.evaluate(footballCtx({ btts: false }, { homeScore: 1, awayScore: 1 }), POINTS).earned).toBe(false);
  });

  it('does not earn when btts is absent from prediction', () => {
    expect(ev.evaluate(footballCtx({ homeScore: 1, awayScore: 1 }, { homeScore: 1, awayScore: 1 }), POINTS)).toEqual({ earned: false, points: 0 });
  });

  it('returns 0 points when not earned', () => {
    expect(ev.evaluate(footballCtx({ btts: true }, { homeScore: 0, awayScore: 0 }), POINTS).points).toBe(0);
  });

  it('returns configuredPoints when earned', () => {
    expect(ev.evaluate(footballCtx({ btts: true }, { homeScore: 1, awayScore: 2 }), POINTS).points).toBe(POINTS);
  });
});

// ─── Over X Goals ─────────────────────────────────────────────────────────────

describe('OverXGoalsEvaluator', () => {
  const ev = new OverXGoalsEvaluator();

  it('earns when overUnder=over and total goals > threshold (3 goals)', () => {
    expect(ev.evaluate(footballCtx({ overUnder: 'over' }, { homeScore: 2, awayScore: 1 }), POINTS, THRESHOLD)).toEqual({ earned: true, points: POINTS });
  });

  it('does not earn when overUnder=over but total equals threshold (2 goals)', () => {
    expect(ev.evaluate(footballCtx({ overUnder: 'over' }, { homeScore: 1, awayScore: 1 }), POINTS, THRESHOLD).earned).toBe(false);
  });

  it('does not earn when overUnder=over but total < threshold (1 goal)', () => {
    expect(ev.evaluate(footballCtx({ overUnder: 'over' }, { homeScore: 1, awayScore: 0 }), POINTS, THRESHOLD).earned).toBe(false);
  });

  it('does not earn when overUnder is not "over"', () => {
    expect(ev.evaluate(footballCtx({ overUnder: 'under' }, { homeScore: 3, awayScore: 2 }), POINTS, THRESHOLD).earned).toBe(false);
  });

  it('does not earn when overUnder is absent', () => {
    expect(ev.evaluate(footballCtx({}, { homeScore: 3, awayScore: 2 }), POINTS, THRESHOLD)).toEqual({ earned: false, points: 0 });
  });
});

// ─── Under X Goals ────────────────────────────────────────────────────────────

describe('UnderXGoalsEvaluator', () => {
  const ev = new UnderXGoalsEvaluator();

  it('earns when overUnder=under and total equals threshold (2 goals)', () => {
    expect(ev.evaluate(footballCtx({ overUnder: 'under' }, { homeScore: 1, awayScore: 1 }), POINTS, THRESHOLD)).toEqual({ earned: true, points: POINTS });
  });

  it('earns when overUnder=under and total < threshold (1 goal)', () => {
    expect(ev.evaluate(footballCtx({ overUnder: 'under' }, { homeScore: 0, awayScore: 1 }), POINTS, THRESHOLD).earned).toBe(true);
  });

  it('does not earn when total > threshold (3 goals)', () => {
    expect(ev.evaluate(footballCtx({ overUnder: 'under' }, { homeScore: 2, awayScore: 1 }), POINTS, THRESHOLD).earned).toBe(false);
  });

  it('does not earn when overUnder is not "under"', () => {
    expect(ev.evaluate(footballCtx({ overUnder: 'over' }, { homeScore: 0, awayScore: 0 }), POINTS, THRESHOLD).earned).toBe(false);
  });
});

// ─── Correct HT Winner ────────────────────────────────────────────────────────

describe('CorrectHtWinnerEvaluator', () => {
  const ev = new CorrectHtWinnerEvaluator();
  const ht = (htHomeScore: number, htAwayScore: number) => ({ htHomeScore, htAwayScore });

  it('earns when predicted HT home lead matches actual (1-0 at HT)', () => {
    expect(ev.evaluate(footballCtx(ht(2, 0), ht(1, 0)), POINTS)).toEqual({ earned: true, points: POINTS });
  });

  it('earns when both predict and result are HT draw (0-0)', () => {
    expect(ev.evaluate(footballCtx(ht(0, 0), ht(0, 0)), POINTS).earned).toBe(true);
  });

  it('earns when predicted HT away lead matches actual', () => {
    expect(ev.evaluate(footballCtx(ht(0, 1), ht(1, 3)), POINTS).earned).toBe(true);
  });

  it('does not earn when predicted HT home lead but actual is away lead', () => {
    expect(ev.evaluate(footballCtx(ht(1, 0), ht(0, 1)), POINTS)).toEqual({ earned: false, points: 0 });
  });

  it('does not earn when no HT prediction in prediction object', () => {
    expect(ev.evaluate(footballCtx({ homeScore: 1, awayScore: 0 }, ht(1, 0)), POINTS).earned).toBe(false);
  });

  it('does not earn when result has no HT score (htHomeScore absent)', () => {
    expect(ev.evaluate(footballCtx(ht(1, 0), { homeScore: 2, awayScore: 0, htAwayScore: 0 }), POINTS).earned).toBe(false);
  });
});

// ─── Exact HT Score ───────────────────────────────────────────────────────────

describe('ExactHtScoreEvaluator', () => {
  const ev = new ExactHtScoreEvaluator();
  const ht = (htHomeScore: number, htAwayScore: number) => ({ htHomeScore, htAwayScore });

  it('earns when predicted HT score matches exactly (1-0)', () => {
    expect(ev.evaluate(footballCtx(ht(1, 0), ht(1, 0)), POINTS).earned).toBe(true);
  });

  it('earns when predicted HT score is 0-0 and actual is 0-0', () => {
    expect(ev.evaluate(footballCtx(ht(0, 0), ht(0, 0)), POINTS).earned).toBe(true);
  });

  it('does not earn when htAwayScore differs', () => {
    expect(ev.evaluate(footballCtx(ht(1, 0), ht(1, 1)), POINTS).earned).toBe(false);
  });

  it('does not earn when htHomeScore differs', () => {
    expect(ev.evaluate(footballCtx(ht(2, 0), ht(1, 0)), POINTS).earned).toBe(false);
  });

  it('does not earn when no HT prediction provided', () => {
    expect(ev.evaluate(footballCtx({ homeScore: 1, awayScore: 0 }, ht(1, 0)), POINTS)).toEqual({ earned: false, points: 0 });
  });

  it('does not earn when result has no HT score', () => {
    expect(ev.evaluate(footballCtx(ht(1, 0), { homeScore: 1, awayScore: 0 }), POINTS).earned).toBe(false);
  });

  it('returns configuredPoints when earned', () => {
    expect(ev.evaluate(footballCtx(ht(2, 1), ht(2, 1)), POINTS).points).toBe(POINTS);
  });
});
