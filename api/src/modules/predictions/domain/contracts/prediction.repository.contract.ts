import { Prediction } from '../entities/prediction.entity';

export interface PredictionRepositoryContract {
  upsert(prediction: Prediction): Promise<Prediction>;
  findByUserAndFixture(userId: string, fixtureId: string, leagueId?: string): Promise<Prediction | null>;
  findByUser(userId: string, filters?: { fixtureId?: string }): Promise<Prediction[]>;
  findByUserForFixtures(userId: string, fixtureIds: string[]): Promise<Prediction[]>;
  findByFixture(fixtureId: string): Promise<Prediction[]>;
  countByLeague(leagueId: string): Promise<number>;
}

export const PREDICTION_REPOSITORY = Symbol('PREDICTION_REPOSITORY');
