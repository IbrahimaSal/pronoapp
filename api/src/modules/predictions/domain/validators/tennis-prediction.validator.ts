import { PredictionValidator, PredictionValidationResult } from './prediction-validator.interface';

export class TennisPredictionValidator implements PredictionValidator {
  validate(prediction: Record<string, any>): PredictionValidationResult {
    const errors: string[] = [];

    if (!prediction.winner) {
      errors.push('winner is required (home or away)');
    } else if (!['home', 'away'].includes(prediction.winner)) {
      errors.push('winner must be "home" or "away"');
    }

    if (!prediction.sets || !Array.isArray(prediction.sets)) {
      errors.push('sets is required and must be an array');
    } else {
      if (prediction.sets.length < 2 || prediction.sets.length > 5) {
        errors.push('sets must have 2 to 5 entries');
      }
      for (let i = 0; i < prediction.sets.length; i++) {
        const set = prediction.sets[i];
        if (set.home == null || set.away == null) {
          errors.push(`Set ${i + 1}: home and away scores are required`);
        } else if (!Number.isInteger(set.home) || !Number.isInteger(set.away) || set.home < 0 || set.away < 0) {
          errors.push(`Set ${i + 1}: scores must be non-negative integers`);
        }
      }
    }

    return { valid: errors.length === 0, errors };
  }
}
