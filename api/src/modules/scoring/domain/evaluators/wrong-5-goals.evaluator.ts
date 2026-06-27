import { ScoringEvaluator, ScoringContext, EvaluatorResult } from './evaluator.interface';
import { getWinnerFromResult } from '../../../events/domain/value-objects/event-result.vo';

export class Wrong5GoalsEvaluator implements ScoringEvaluator {
  evaluate(ctx: ScoringContext, configuredPoints: number): EvaluatorResult {
    const { prediction, result, sportSlug } = ctx;
    if (sportSlug !== 'football') return { earned: false, points: 0 };

    const predictedWinner = getWinnerFromResult(sportSlug, prediction);
    const actualWinner = getWinnerFromResult(sportSlug, result);
    const margin = Math.abs(result.homeScore - result.awayScore);
    const earned = predictedWinner !== actualWinner && margin >= 5;
    return { earned, points: earned ? configuredPoints : 0 };
  }
}
