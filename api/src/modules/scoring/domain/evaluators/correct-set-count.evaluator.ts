import { ScoringEvaluator, ScoringContext, EvaluatorResult } from './evaluator.interface';

export class CorrectSetCountEvaluator implements ScoringEvaluator {
  evaluate(ctx: ScoringContext, configuredPoints: number): EvaluatorResult {
    const { prediction, result, sportSlug } = ctx;

    if (sportSlug !== 'tennis') {
      return { earned: false, points: 0 };
    }

    if (!prediction.sets || !result.sets) {
      return { earned: false, points: 0 };
    }

    const earned = prediction.sets.length === result.sets.length;

    return {
      earned,
      points: earned ? configuredPoints : 0,
      detail: earned ? `Correct set count: ${result.sets.length}` : undefined,
    };
  }
}
