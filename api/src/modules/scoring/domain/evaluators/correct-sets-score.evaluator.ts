import { ScoringEvaluator, ScoringContext, EvaluatorResult } from './evaluator.interface';

export class CorrectSetsScoreEvaluator implements ScoringEvaluator {
  evaluate(ctx: ScoringContext, configuredPoints: number): EvaluatorResult {
    const { prediction, result, sportSlug } = ctx;

    if (sportSlug !== 'tennis') {
      return { earned: false, points: 0 };
    }

    if (!prediction.sets || !result.sets) {
      return { earned: false, points: 0 };
    }

    if (prediction.sets.length !== result.sets.length) {
      return { earned: false, points: 0 };
    }

    const allMatch = prediction.sets.every(
      (pSet: { home: number; away: number }, i: number) =>
        pSet.home === result.sets[i].home && pSet.away === result.sets[i].away,
    );

    return {
      earned: allMatch,
      points: allMatch ? configuredPoints : 0,
      detail: allMatch ? 'Correct sets score' : undefined,
    };
  }
}
