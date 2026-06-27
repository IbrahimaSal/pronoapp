import { ScoringEvaluator, ScoringContext, EvaluatorResult } from './evaluator.interface';

function isTiebreak(home: number, away: number): boolean {
  return (home === 7 && away === 6) || (home === 6 && away === 7);
}

export class CorrectTiebreakEvaluator implements ScoringEvaluator {
  evaluate(ctx: ScoringContext, configuredPoints: number): EvaluatorResult {
    const { prediction, result, sportSlug } = ctx;
    if (sportSlug !== 'tennis') return { earned: false, points: 0 };
    if (prediction.tiebreak === undefined || prediction.tiebreak === null) return { earned: false, points: 0 };

    const sets = result.sets as Array<{ home: number; away: number }> | undefined;
    const actualHasTiebreak = sets?.some(s => isTiebreak(s.home, s.away)) ?? false;
    const earned = prediction.tiebreak === actualHasTiebreak;
    return { earned, points: earned ? configuredPoints : 0 };
  }
}
