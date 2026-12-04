import { apiService } from './api.service';
import type { Prediction, PredictionInput, PredictionListItem, BreakdownEntry } from '@matchflair/shared-types/prediction.types';

export interface EventPredictionStatus {
  prediction:   Record<string, any>;
  submittedAt:  string | null;
  pointsEarned: number | null;
  pointsLive:   number | null;
}

export interface LeagueMemberPrediction {
  userId:       string;
  displayName:  string;
  avatarUrl:    string | null;
  prediction:   { homeScore: number; awayScore: number } | null;
  pointsEarned: number | null;
  pointsLive:   number | null;
  breakdown:    BreakdownEntry[] | null;
  revealed:     boolean;
  isMe:         boolean;
}

export interface LeagueWithPredictions {
  leagueId:   string;
  leagueName: string;
  members:    LeagueMemberPrediction[];
}

class PredictionsService {
  async createPrediction(eventId: string, prediction: PredictionInput): Promise<Prediction> {
    return apiService.post<Prediction>('/api/predictions', {
      fixtureId: eventId,
      prediction,
    });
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
