import { buildPredictionPayload } from '@matchflair/format';
import { apiService } from './api.service';
import type {
  EventPredictionStatus,
  LeagueWithPredictions,
  Prediction,
  PredictionInput,
  PredictionListItem,
} from '@matchflair/shared-types/prediction.types';

export type { EventPredictionStatus, LeagueWithPredictions };

class PredictionsService {
  async createPrediction(eventId: string, prediction: PredictionInput): Promise<Prediction> {
    return apiService.post<Prediction>('/api/predictions', {
      fixtureId: eventId,
      prediction,
    });
  }

  // L'API remplace tout le pronostic : sans relecture, le prono rapide effacerait les bonus du formulaire complet
  // (BUG-029). Une relecture en échec lève l'erreur plutôt que d'envoyer le score seul.
  async submitQuickPrediction(
    eventId: string,
    score: { homeScore: number; awayScore: number },
  ): Promise<ReturnType<typeof buildPredictionPayload>> {
    const existing = await this.getFixturePrediction(eventId);
    const prediction = buildPredictionPayload(score.homeScore, score.awayScore, existing?.prediction ?? null);
    await this.createPrediction(eventId, prediction);
    return prediction;
  }

  async getMyPredictionsList(filters: {
    sport?: string;
    status?: string;
    page?: number;
  } = {}): Promise<{ items: PredictionListItem[]; total: number; page: number; pageSize: number }> {
    const params = new URLSearchParams();
    params.append('page', String(filters.page ?? 1));
    if (filters.sport) params.append('sport', filters.sport);
    if (filters.status) params.append('status', filters.status);
    return apiService.get(`/api/predictions/me?${params.toString()}`);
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

  async getFixturePrediction(fixtureId: string): Promise<Prediction | null> {
    const list = await this.getMyPredictions({ eventId: fixtureId });
    return list.length > 0 ? list[0] : null;
  }

  async getLeaguesForFixture(fixtureId: string): Promise<{ leagues: LeagueWithPredictions[] }> {
    return apiService.get<{ leagues: LeagueWithPredictions[] }>(
      `/api/predictions/fixture/${fixtureId}/leagues`,
    );
  }
}

export const predictionsService = new PredictionsService();
