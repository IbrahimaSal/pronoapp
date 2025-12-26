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
