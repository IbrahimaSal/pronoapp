export interface PredictionValidationResult {
  valid: boolean;
  errors: string[];
}

export interface PredictionValidator {
  validate(prediction: Record<string, any>): PredictionValidationResult;
}
