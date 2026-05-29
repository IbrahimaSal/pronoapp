import { ScoringEvaluator, ScoringContext, EvaluatorResult } from './evaluator.interface';

export class BttsEvaluator implements ScoringEvaluator {
  evaluate(ctx: ScoringContext, configuredPoints: number): EvaluatorResult {
    const { prediction, result, sportSlug } = ctx;
    if (sportSlug !== 'football') return { earned: false, points: 0 };
    if (prediction.btts === undefined || prediction.btts === null) return { earned: false, points: 0 };

    const actualBtts = result.homeScore > 0 && result.awayScore > 0;
    const earned = prediction.btts === actualBtts;
    return { earned, points: earned ? configuredPoints : 0 };
  }
}
