export interface ScoringContext {
  prediction: Record<string, any>;
  result: Record<string, any>;
  odds: Record<string, any> | null;
  sportSlug: string;
}

export interface EvaluatorResult {
  earned: boolean;
  points: number;
  detail?: string;
}

export interface ScoringEvaluator {
  evaluate(ctx: ScoringContext, configuredPoints: number, config?: Record<string, unknown>): EvaluatorResult;
}
