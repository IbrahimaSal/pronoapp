export interface Prediction {
  id: string;
  userId: string;
  eventId: string;
  prediction: Record<string, any>;
  oddsSnapshot: Record<string, any> | null;
  pointsEarned: number | null;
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
