import { ScoringEvaluator, ScoringContext, EvaluatorResult } from './evaluator.interface';
import { getWinnerFromResult } from '../../../events/domain/value-objects/event-result.vo';

export class OddsMultiplierEvaluator implements ScoringEvaluator {
  evaluate(ctx: ScoringContext, configuredPoints: number): EvaluatorResult {
    const { prediction, result, odds, sportSlug } = ctx;

    if (!odds) {
      return { earned: false, points: 0 };
    }

    const predictedWinner = this.getWinnerFromPrediction(sportSlug, prediction);
    const actualWinner = getWinnerFromResult(sportSlug, result);

    if (predictedWinner !== actualWinner) {
      return { earned: false, points: 0 };
    }

    const oddsValue = this.getOddsForOutcome(odds, actualWinner);
    if (!oddsValue || oddsValue <= 1) {
      return { earned: false, points: 0 };
    }

    const bonus = Math.round(configuredPoints * oddsValue * 10) / 10;

    return {
      earned: true,
      points: bonus,
      detail: `Odds multiplier: x${oddsValue}`,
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
      default:
        return prediction.winner ?? 'draw';
    }
  }

  private getOddsForOutcome(odds: Record<string, any>, outcome: string): number | null {
    switch (outcome) {
      case 'home': return odds.homeWin ?? null;
      case 'away': return odds.awayWin ?? null;
      case 'draw': return odds.draw ?? null;
      default: return null;
    }
  }
}
