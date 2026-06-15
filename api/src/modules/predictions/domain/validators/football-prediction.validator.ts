import { PredictionValidator, PredictionValidationResult } from './prediction-validator.interface';

export class FootballPredictionValidator implements PredictionValidator {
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

    if (errors.length > 0) return { valid: false, errors };

    const home: number = prediction.homeScore;
    const away: number = prediction.awayScore;
    const bonus = prediction.bonus_predictions;

    if (bonus) {
      const isScoreless = home === 0 && away === 0;

      if (isScoreless) {
        const hasGoalscorerData =
          bonus.firstScorer?.team != null ||
          bonus.firstScorer?.name ||
          bonus.firstGoalWindow != null ||
          (Array.isArray(bonus.anytimeScorers) &&
            bonus.anytimeScorers.some((s: any) => s.team != null || s.name));
        if (hasGoalscorerData) {
          errors.push('bonus goalscorer fields cannot be set when the predicted score is 0-0');
        }
      }

      if (bonus.firstScorer) {
        if (bonus.firstScorer.name && !bonus.firstScorer.team) {
          errors.push('firstScorer.team is required when firstScorer.name is provided');
        }
        if (bonus.firstScorer.team === 'home' && home === 0) {
          errors.push('firstScorer.team cannot be "home" when homeScore is 0');
        }
        if (bonus.firstScorer.team === 'away' && away === 0) {
          errors.push('firstScorer.team cannot be "away" when awayScore is 0');
        }
      }

      if (!isScoreless && bonus.firstGoalWindow != null && home + away === 0) {
        errors.push('firstGoalWindow requires at least one goal to be predicted');
      }

      if (bonus.redCard?.enabled && !bonus.redCard.team) {
        errors.push('redCard.team is required when redCard.enabled is true');
      }
    }

    return { valid: errors.length === 0, errors };
  }
}
