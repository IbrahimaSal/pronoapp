export interface PredictedScore {
  homeScore: number;
  awayScore: number;
}

// Score d'un pronostic de football (JSON libre côté API), ou null s'il n'en contient pas.
export function predictedScore(prediction: Record<string, unknown> | null | undefined): PredictedScore | null {
  const home = prediction?.homeScore;
  const away = prediction?.awayScore;
  return typeof home === 'number' && typeof away === 'number' ? { homeScore: home, awayScore: away } : null;
}
