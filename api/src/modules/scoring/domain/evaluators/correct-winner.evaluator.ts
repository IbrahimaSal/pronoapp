import { ScoringEvaluator, ScoringContext, EvaluatorResult } from './evaluator.interface';
import { getWinnerFromResult } from '../../../events/domain/value-objects/event-result.vo';

export class CorrectWinnerEvaluator implements ScoringEvaluator {
  evaluate(ctx: ScoringContext, configuredPoints: number): EvaluatorResult {
    const predictedWinner = this.getWinnerFromPrediction(ctx.sportSlug, ctx.prediction);
    const actualWinner = getWinnerFromResult(ctx.sportSlug, ctx.result);

    const earned = predictedWinner === actualWinner;
    return {
      earned,
      points: earned ? configuredPoints : 0,
      detail: earned ? `Correct winner: ${actualWinner}` : undefined,
    };
  }

  private getWinnerFromPrediction(sportSlug: string, prediction: Record<string, any>): string {
    switch (sportSlug) {
      case 'football':
      case 'basketball':
      case 'rugby': {
        const home = prediction.homeScore as number;
        const away = prediction.awayScore as number;
        if (home > away) return 'home';
        if (away > home) return 'away';
        return 'draw';
      }
      case 'tennis':
      case 'ufc':
      case 'boxing':
      case 'wrestling':
        return prediction.winner;
      default:
        return 'draw';
    }
  }
}
