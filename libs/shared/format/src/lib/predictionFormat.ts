import type { PredictionListItem } from '@matchflair/shared-types/prediction.types';

export function formatPrediction(item: Pick<PredictionListItem, 'predictionData' | 'fixture'>): string {
  const { predictionData, fixture } = item;
  if (fixture.sportSlug === 'tennis') {
    const winner = predictionData.winner === 'home' ? fixture.homeTeam : fixture.awayTeam;
    return `Vainqueur : ${winner}`;
  }
  if (predictionData.homeScore != null && predictionData.awayScore != null) {
    return `${predictionData.homeScore} – ${predictionData.awayScore}`;
  }
  return '—';
}
