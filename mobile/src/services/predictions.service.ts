import { apiService } from './api.service';
import type { Prediction, PredictionInput } from '../types/prediction.types';

export interface EventPredictionStatus {
  prediction: Record<string, any>;
  submittedAt: string | null;
}

class PredictionsService {
  async createPrediction(eventId: string, prediction: PredictionInput): Promise<Prediction> {
    return apiService.post<Prediction>('/api/predictions', {
      fixtureId: eventId,
      prediction,
    });
  }

  async getMyPredictions(filters?: { eventId?: string }): Promise<Prediction[]> {
    const params = new URLSearchParams();
    if (filters?.eventId) params.append('fixtureId', filters.eventId);
    const query = params.toString() ? `?${params.toString()}` : '';
    return apiService.get<Prediction[]>(`/api/predictions/me${query}`);
  }

  async getMyPredictionsForEvents(eventIds: string[]): Promise<Record<string, EventPredictionStatus>> {
    if (eventIds.length === 0) return {};
    const chunks: string[][] = [];
    for (let i = 0; i < eventIds.length; i += 50) chunks.push(eventIds.slice(i, i + 50));
    const results = await Promise.all(
      chunks.map((chunk) =>
        apiService.get<Record<string, EventPredictionStatus>>(
          `/api/predictions/me/events?eventIds=${chunk.join(',')}`,
        ).catch(() => ({} as Record<string, EventPredictionStatus>)),
      ),
    );
    return Object.assign({}, ...results);
  }
}

export const predictionsService = new PredictionsService();
