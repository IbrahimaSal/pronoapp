import { PredictionValidator, PredictionValidationResult } from './prediction-validator.interface';

const VALID_SET_SCORES = new Set([
  '6-0', '6-1', '6-2', '6-3', '6-4',
  '0-6', '1-6', '2-6', '3-6', '4-6',
  '7-5', '5-7',
  '7-6', '6-7',
]);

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
      } else {
        for (let i = 0; i < prediction.sets.length; i++) {
          const set = prediction.sets[i];
          if (set.home == null || set.away == null) {
            errors.push(`Set ${i + 1}: home and away scores are required`);
          } else if (!Number.isInteger(set.home) || !Number.isInteger(set.away) || set.home < 0 || set.away < 0) {
            errors.push(`Set ${i + 1}: scores must be non-negative integers`);
          } else if (!VALID_SET_SCORES.has(`${set.home}-${set.away}`)) {
            errors.push(`Set ${i + 1}: score ${set.home}-${set.away} is not a valid tennis set score`);
          }
        }

        if (errors.length === 0 && prediction.winner) {
          const sets: Array<{ home: number; away: number }> = prediction.sets;
          const homeSetsWon = sets.filter((s) => s.home > s.away).length;
          const awaySetsWon = sets.filter((s) => s.away > s.home).length;
          if (prediction.winner === 'home' && homeSetsWon <= awaySetsWon) {
            errors.push('winner is "home" but home player did not win more sets than away');
          }
          if (prediction.winner === 'away' && awaySetsWon <= homeSetsWon) {
            errors.push('winner is "away" but away player did not win more sets than home');
          }
        }
      }
    }

    return { valid: errors.length === 0, errors };
  }
}
