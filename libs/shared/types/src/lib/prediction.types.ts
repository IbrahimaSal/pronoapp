export interface Prediction {
  id: string;
  userId: string;
  eventId: string;
  prediction: Record<string, any>;
  oddsSnapshot: Record<string, any> | null;
  oddsMultiplier?: number | null;
  pointsEarned: number | null;
  pointsLive: number | null;
  breakdown: Record<string, any> | null;
  createdAt: string;
  updatedAt: string;
}

// Sport-specific prediction input types
export interface FootballPredictionInput {
  homeScore: number;
  awayScore: number;
}

export interface BasketballPredictionInput {
  homeScore: number;
  awayScore: number;
}

export interface TennisPredictionInput {
  winner: 'home' | 'away';
  sets: Array<{ home: number; away: number }>;
}

export type PredictionInput =
  | FootballPredictionInput
  | BasketballPredictionInput
  | TennisPredictionInput;

export interface PredictionBreakdown {
  [ruleKey: string]: {
    points: number;
    detail?: string;
  };
}

export interface BreakdownEntry {
  ruleKey: string;
  label: string;
  points: number;
  satisfied: boolean;
}

export interface PredictionFixture {
  id: string;
  homeTeam: string;
  awayTeam: string;
  scheduledAt: string;
  status: string;
  homeScore: number | null;
  awayScore: number | null;
  competitionName: string;
  sportSlug: string;
}

export interface PredictionListItem {
  id: string;
  predictionData: Record<string, any>;
  pointsEarned: number | null;
  pointsLive: number | null;
  pointsBase: number;
  pointsBonusMatch: number;
  pointsMultiplier: number;
  pointsPenalty: number;
  scoringStatus: string;
  breakdown: BreakdownEntry[] | null;
  submittedAt: string | null;
  fixture: PredictionFixture;
}

// GET /api/predictions/me?fixtureId= et POST /api/predictions. leagueId null : pronostic global, celui que les
// clients posent (aucun n'envoie de leagueId).
export interface MyPrediction {
  id: string;
  userId: string;
  fixtureId: string;
  leagueId: string | null;
  prediction: Record<string, any>;
  oddsHome: number | null;
  oddsDraw: number | null;
  oddsAway: number | null;
  oddsMultiplier: number | null;
  submittedAt: string | null;
  pointsEarned: number | null;
  pointsLive: number | null;
  breakdown: BreakdownEntry[] | null;
  createdAt: string;
  updatedAt: string;
}

// GET /api/predictions/me/events?eventIds= : une entrée par match pronostiqué, indexée par identifiant du match.
export interface EventPredictionStatus {
  prediction: Record<string, any>;
  submittedAt: string | null;
  pointsEarned: number | null;
  pointsLive: number | null;
}

export interface LeagueMemberPrediction {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  prediction: { homeScore: number; awayScore: number } | null;
  pointsEarned: number | null;
  pointsLive: number | null;
  breakdown: BreakdownEntry[] | null;
  revealed: boolean;
  isMe: boolean;
}

// GET /api/predictions/fixture/:id/leagues : membres triés par points décroissants ; avant le coup d'envoi, seul
// le pronostic du joueur connecté est renseigné.
export interface LeagueWithPredictions {
  leagueId: string;
  leagueName: string;
  members: LeagueMemberPrediction[];
}
