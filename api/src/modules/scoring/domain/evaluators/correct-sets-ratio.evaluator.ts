import { ScoringEvaluator, ScoringContext, EvaluatorResult } from './evaluator.interface';

export class CorrectSetsRatioEvaluator implements ScoringEvaluator {
  evaluate(ctx: ScoringContext, configuredPoints: number): EvaluatorResult {
    const { prediction, result, sportSlug } = ctx;
    if (sportSlug !== 'tennis') return { earned: false, points: 0 };
    if (!prediction.sets || !Array.isArray(prediction.sets)) return { earned: false, points: 0 };

    const predHomeSets = prediction.sets.filter((s: any) => s.home > s.away).length;
    const predAwaySets = prediction.sets.filter((s: any) => s.away > s.home).length;

    const totalSetsWon = result.totalSetsWon as { home: number; away: number } | undefined;
    if (!totalSetsWon) return { earned: false, points: 0 };

    const earned = predHomeSets === totalSetsWon.home && predAwaySets === totalSetsWon.away;
    return { earned, points: earned ? configuredPoints : 0 };
  }
}
