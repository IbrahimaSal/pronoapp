import { apiService } from './api.service';
import type { EventDetail, MatchDetails } from '../types/event.types';

export interface CompetitionPlayer {
  name: string;
  teamName: string;
  number: string | null;
  position: string | null;
}

export interface CompetitionSummary {
  id: string;
  name: string;
  country: string | null;
  logoUrl: string | null;
  sportSlug: string;
  finishedCount: number;
  scheduledCount: number;
}

class EventsService {
  async getUpcomingEvents(limit?: number): Promise<EventDetail[]> {
    const params = limit ? `?limit=${limit}` : '';
    return apiService.get<EventDetail[]>(`/api/events/upcoming${params}`);
  }

  async getEvents(filters?: { status?: string; sportSlug?: string; competitionId?: string; trackedOnly?: boolean }): Promise<EventDetail[]> {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.sportSlug) params.append('sportSlug', filters.sportSlug);
    if (filters?.competitionId) params.append('competitionId', filters.competitionId);
    if (filters?.trackedOnly) params.append('trackedOnly', 'true');
    const query = params.toString() ? `?${params.toString()}` : '';
    return apiService.get<EventDetail[]>(`/api/events${query}`);
  }

  async getResults(filters?: { sportSlug?: string; limit?: number; skip?: number; competitionId?: string; trackedOnly?: boolean }): Promise<EventDetail[]> {
    const params = new URLSearchParams();
    if (filters?.sportSlug) params.append('sportSlug', filters.sportSlug);
    if (filters?.limit) params.append('limit', String(filters.limit));
    if (filters?.skip) params.append('skip', String(filters.skip));
    if (filters?.competitionId) params.append('competitionId', filters.competitionId);
    if (filters?.trackedOnly) params.append('trackedOnly', 'true');
    const query = params.toString() ? `?${params.toString()}` : '';
    return apiService.get<EventDetail[]>(`/api/events/results${query}`);
  }

  async getCompetitions(sport?: string): Promise<CompetitionSummary[]> {
    const query = sport ? `?sport=${sport}` : '';
    return apiService.get<CompetitionSummary[]>(`/api/events/competitions${query}`);
  }

  async getMyUpcomingEvents(limit?: number): Promise<EventDetail[]> {
    const params = limit ? `?limit=${limit}` : '';
    return apiService.get<EventDetail[]>(`/api/events/my-upcoming${params}`);
  }

  async getEventDetail(eventId: string): Promise<EventDetail> {
    return apiService.get<EventDetail>(`/api/events/${eventId}`);
  }

  async getEventDetails(eventId: string): Promise<MatchDetails> {
    return apiService.get<MatchDetails>(`/api/events/${eventId}/details`);
  }

  async getCompetitionPlayers(competitionId: string): Promise<CompetitionPlayer[]> {
    return apiService.get<CompetitionPlayer[]>(`/api/events/competitions/${competitionId}/players`).catch(() => []);
  }
}

export const eventsService = new EventsService();
