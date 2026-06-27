import { ScoringEvaluator, ScoringContext, EvaluatorResult } from './evaluator.interface';

export class CorrectOtEvaluator implements ScoringEvaluator {
  evaluate(ctx: ScoringContext, configuredPoints: number): EvaluatorResult {
    const { prediction, result, sportSlug } = ctx;
    if (sportSlug !== 'basketball') return { earned: false, points: 0 };
    if (prediction.overtime === undefined || prediction.overtime === null) return { earned: false, points: 0 };

    const earned = prediction.overtime === (result.hasOt === true);
    return { earned, points: earned ? configuredPoints : 0 };
  }
}
