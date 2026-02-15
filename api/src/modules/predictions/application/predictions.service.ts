import { Inject, Injectable } from '@nestjs/common';
import {
  PREDICTION_REPOSITORY,
  PredictionRepositoryContract,
} from '../domain/contracts/prediction.repository.contract';
import { CreatePredictionUseCase } from './use-cases/create-prediction.use-case';

@Injectable()
export class PredictionsService {
  constructor(
    @Inject(PREDICTION_REPOSITORY)
    private readonly predictionRepo: PredictionRepositoryContract,
    private readonly createPredictionUseCase: CreatePredictionUseCase,
  ) {}

  async createPrediction(input: {
    userId: string;
    eventId: string;
    prediction: Record<string, any>;
  }) {
    const pred = await this.createPredictionUseCase.execute(input);
    return pred.toJSON();
  }

  async getMyPredictions(userId: string, filters?: { eventId?: string; seasonId?: string }) {
    const preds = await this.predictionRepo.findByUser(userId, filters);
    return preds.map((p) => p.toJSON());
  }
}
