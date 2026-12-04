import { Prediction } from '../entities/prediction.entity';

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
  breakdown: any[] | null;
  submittedAt: Date | null;
  fixture: {
    id: string;
    homeTeam: string;
    awayTeam: string;
    scheduledAt: Date;
    status: string;
    homeScore: number | null;
    awayScore: number | null;
    competitionName: string;
    sportSlug: string;
  };
}

export interface PaginatedPredictions {
  items: PredictionListItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PredictionRepositoryContract {
  upsert(prediction: Prediction): Promise<Prediction>;
  findByUserAndFixture(userId: string, fixtureId: string, leagueId?: string): Promise<Prediction | null>;
  findByUser(userId: string, filters?: { fixtureId?: string }): Promise<Prediction[]>;
  findByUserForFixtures(userId: string, fixtureIds: string[]): Promise<Prediction[]>;
  findByFixture(fixtureId: string): Promise<Prediction[]>;
  findByUserPaginated(
    userId: string,
    filters: { sport?: string; scoringStatus?: string },
    page: number,
    pageSize: number,
  ): Promise<PaginatedPredictions>;
  // Verrou des règles d'une ligue (BUG-030) : pronostics de ses membres sur ses compétitions, posés ou modifiés
  // depuis `since` (création de la ligue). Les pronostics sont globaux (league_id nul) : on ne filtre pas dessus.
  countLeaguePredictionsSince(leagueId: string, since: Date): Promise<number>;
}

export const PREDICTION_REPOSITORY = Symbol('PREDICTION_REPOSITORY');
