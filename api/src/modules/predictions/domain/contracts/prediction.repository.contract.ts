import { Prediction } from '../entities/prediction.entity';

export interface PredictionRepositoryContract {
  upsert(prediction: Prediction): Promise<Prediction>;
  findByUserAndEvent(userId: string, eventId: string): Promise<Prediction | null>;
  findByUser(userId: string, filters?: { eventId?: string; seasonId?: string }): Promise<Prediction[]>;
  findByEvent(eventId: string): Promise<Prediction[]>;
}

export const PREDICTION_REPOSITORY = Symbol('PREDICTION_REPOSITORY');
