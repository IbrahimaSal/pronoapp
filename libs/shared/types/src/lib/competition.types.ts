export type PredictionStatus = 'to_do' | 'imminent' | 'done';

export interface Match {
  id: string;
  homeTeam: string;
  awayTeam: string;
  homeTeamLogo?: string;
  awayTeamLogo?: string;
  startTime: Date;
}

export interface Competition {
  id: string;
  name: string;
  sport: string;
  icon: string;
  nextMatch: Match;
  predictionStatus: PredictionStatus;
  userRank: number;
  successRate: number;
  totalPredictions: number;
}

// GET /api/events/competitions : compétitions suivies, saisons remplacées exclues.
export interface CompetitionSummary {
  id: string;
  externalId: string;
  name: string;
  country: string | null;
  logoUrl: string | null;
  sportSlug: string;
  finishedCount: number;
  scheduledCount: number;
}
