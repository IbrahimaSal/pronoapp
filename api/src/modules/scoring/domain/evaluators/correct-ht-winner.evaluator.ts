import { ScoringEvaluator, ScoringContext, EvaluatorResult } from './evaluator.interface';

function htWinner(home: number, away: number): 'home' | 'away' | 'draw' {
  if (home > away) return 'home';
  if (away > home) return 'away';
  return 'draw';
}

export class CorrectHtWinnerEvaluator implements ScoringEvaluator {
  evaluate(ctx: ScoringContext, configuredPoints: number): EvaluatorResult {
    const { prediction, result, sportSlug } = ctx;
    if (sportSlug !== 'football') return { earned: false, points: 0 };
    if (prediction.htHomeScore == null || prediction.htAwayScore == null) return { earned: false, points: 0 };
    if (result.htHomeScore == null || result.htAwayScore == null) return { earned: false, points: 0 };

    const earned = htWinner(prediction.htHomeScore, prediction.htAwayScore) === htWinner(result.htHomeScore, result.htAwayScore);
    return { earned, points: earned ? configuredPoints : 0 };
  }
}
