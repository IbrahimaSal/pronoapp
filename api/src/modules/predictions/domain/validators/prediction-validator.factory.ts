import { PredictionValidator } from './prediction-validator.interface';
import { FootballPredictionValidator } from './football-prediction.validator';
import { BasketballPredictionValidator } from './basketball-prediction.validator';
import { TennisPredictionValidator } from './tennis-prediction.validator';
const validators: Record<string, PredictionValidator> = {
  football: new FootballPredictionValidator(),
  basketball: new BasketballPredictionValidator(),
  tennis: new TennisPredictionValidator(),
};

export class PredictionValidatorFactory {
  static getValidator(sportSlug: string): PredictionValidator | null {
    return validators[sportSlug] ?? null;
  }
}
