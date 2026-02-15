import { ScoringEvaluator, ScoringContext, EvaluatorResult } from './evaluator.interface';

const METHOD_GROUPS: Record<string, string[]> = {
  KO_TKO: ['KO_TKO', 'KO', 'TKO'],
  SUBMISSION: ['SUBMISSION'],
  DECISION: ['DECISION', 'UNANIMOUS_DECISION', 'SPLIT_DECISION', 'MAJORITY_DECISION'],
  DQ: ['DQ', 'DISQUALIFICATION'],
};

export class CorrectMethodEvaluator implements ScoringEvaluator {
  evaluate(ctx: ScoringContext, configuredPoints: number): EvaluatorResult {
    const { prediction, result, sportSlug } = ctx;

    if (!['ufc', 'boxing', 'wrestling'].includes(sportSlug)) {
      return { earned: false, points: 0 };
    }

    if (!prediction.method || !result.method) {
      return { earned: false, points: 0 };
    }

    const earned = this.methodsMatch(prediction.method, result.method);

    return {
      earned,
      points: earned ? configuredPoints : 0,
      detail: earned ? `Correct method: ${result.method}` : undefined,
    };
  }

  private methodsMatch(predicted: string, actual: string): boolean {
    if (predicted === actual) return true;

    for (const group of Object.values(METHOD_GROUPS)) {
      if (group.includes(predicted) && group.includes(actual)) {
        return true;
      }
    }
    return false;
  }
}
