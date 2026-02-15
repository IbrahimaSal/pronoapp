import { PredictionValidator, PredictionValidationResult } from './prediction-validator.interface';

export class BasketballPredictionValidator implements PredictionValidator {
  validate(prediction: Record<string, any>): PredictionValidationResult {
    const errors: string[] = [];

    if (prediction.homeScore == null) {
      errors.push('homeScore is required');
    } else if (!Number.isInteger(prediction.homeScore) || prediction.homeScore < 0) {
      errors.push('homeScore must be a non-negative integer');
    }

    if (prediction.awayScore == null) {
      errors.push('awayScore is required');
    } else if (!Number.isInteger(prediction.awayScore) || prediction.awayScore < 0) {
      errors.push('awayScore must be a non-negative integer');
    }

    // Basketball cannot draw
    if (prediction.homeScore != null && prediction.awayScore != null) {
      if (prediction.homeScore === prediction.awayScore) {
        errors.push('Basketball cannot end in a draw');
      }
    }

    return { valid: errors.length === 0, errors };
  }
}
