import { PredictionValidator, PredictionValidationResult } from './prediction-validator.interface';

const VALID_METHODS = ['KO_TKO', 'SUBMISSION', 'DECISION', 'DQ'];

export class CombatPredictionValidator implements PredictionValidator {
  validate(prediction: Record<string, any>): PredictionValidationResult {
    const errors: string[] = [];

    if (!prediction.winner) {
      errors.push('winner is required (home or away)');
    } else if (!['home', 'away'].includes(prediction.winner)) {
      errors.push('winner must be "home" or "away"');
    }

    if (prediction.method && !VALID_METHODS.includes(prediction.method)) {
      errors.push(`method must be one of: ${VALID_METHODS.join(', ')}`);
    }

    if (prediction.round != null) {
      if (!Number.isInteger(prediction.round) || prediction.round < 1) {
        errors.push('round must be a positive integer');
      }
    }

    return { valid: errors.length === 0, errors };
  }
}
