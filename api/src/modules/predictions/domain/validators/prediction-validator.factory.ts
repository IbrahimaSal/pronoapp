import { PredictionValidator } from './prediction-validator.interface';
import { FootballPredictionValidator } from './football-prediction.validator';
import { BasketballPredictionValidator } from './basketball-prediction.validator';
import { TennisPredictionValidator } from './tennis-prediction.validator';
import { CombatPredictionValidator } from './combat-prediction.validator';
import { RugbyPredictionValidator } from './rugby-prediction.validator';

const validators: Record<string, PredictionValidator> = {
  football: new FootballPredictionValidator(),
  basketball: new BasketballPredictionValidator(),
  tennis: new TennisPredictionValidator(),
  ufc: new CombatPredictionValidator(),
  boxing: new CombatPredictionValidator(),
  wrestling: new CombatPredictionValidator(),
  rugby: new RugbyPredictionValidator(),
};

export class PredictionValidatorFactory {
  static getValidator(sportSlug: string): PredictionValidator | null {
    return validators[sportSlug] ?? null;
  }
}
