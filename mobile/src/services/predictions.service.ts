import { apiService } from './api.service';
import type { Prediction, PredictionInput } from '../types/prediction.types';

class PredictionsService {
  async createPrediction(eventId: string, prediction: PredictionInput): Promise<Prediction> {
    return apiService.post<Prediction>('/api/predictions', {
      fixtureId: eventId,
      prediction,
    });
  }

  async getMyPredictions(filters?: { eventId?: string; seasonId?: string }): Promise<Prediction[]> {
    const params = new URLSearchParams();
    if (filters?.eventId) params.append('eventId', filters.eventId);
    if (filters?.seasonId) params.append('seasonId', filters.seasonId);
    const query = params.toString() ? `?${params.toString()}` : '';
    return apiService.get<Prediction[]>(`/api/predictions/me${query}`);
  }
}

export const predictionsService = new PredictionsService();
