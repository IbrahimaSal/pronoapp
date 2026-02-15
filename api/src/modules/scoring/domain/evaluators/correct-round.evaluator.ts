import { ScoringEvaluator, ScoringContext, EvaluatorResult } from './evaluator.interface';

export class CorrectRoundEvaluator implements ScoringEvaluator {
  evaluate(ctx: ScoringContext, configuredPoints: number): EvaluatorResult {
    const { prediction, result, sportSlug } = ctx;

    if (!['ufc', 'boxing'].includes(sportSlug)) {
      return { earned: false, points: 0 };
    }

    if (prediction.round == null || result.round == null) {
      return { earned: false, points: 0 };
    }

    const earned = prediction.round === result.round;

    return {
      earned,
      points: earned ? configuredPoints : 0,
      detail: earned ? `Correct round: ${result.round}` : undefined,
    };
  }
}
