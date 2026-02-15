import { ScoringEvaluator, ScoringContext, EvaluatorResult } from './evaluator.interface';

export class CorrectGoalDifferenceEvaluator implements ScoringEvaluator {
  evaluate(ctx: ScoringContext, configuredPoints: number): EvaluatorResult {
    const { prediction, result, sportSlug } = ctx;

    if (!['football', 'rugby'].includes(sportSlug)) {
      return { earned: false, points: 0 };
    }

    const predictedDiff = prediction.homeScore - prediction.awayScore;
    const actualDiff = result.homeScore - result.awayScore;
    const earned = predictedDiff === actualDiff;

    return {
      earned,
      points: earned ? configuredPoints : 0,
      detail: earned ? `Correct difference: ${actualDiff}` : undefined,
    };
  }
}
