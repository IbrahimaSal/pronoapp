import { apiService } from './api.service';
import type { EventDetail } from '../types/event.types';

class EventsService {
  async getUpcomingEvents(limit?: number): Promise<EventDetail[]> {
    const params = limit ? `?limit=${limit}` : '';
    return apiService.get<EventDetail[]>(`/api/events/upcoming${params}`);
  }

  async getEvents(filters?: { seasonId?: string; status?: string; sportSlug?: string }): Promise<EventDetail[]> {
    const params = new URLSearchParams();
    if (filters?.seasonId) params.append('seasonId', filters.seasonId);
    if (filters?.status) params.append('status', filters.status);
    if (filters?.sportSlug) params.append('sportSlug', filters.sportSlug);
    const query = params.toString() ? `?${params.toString()}` : '';
    return apiService.get<EventDetail[]>(`/api/events${query}`);
  }

  async getResults(filters?: { sportSlug?: string; limit?: number }): Promise<EventDetail[]> {
    const params = new URLSearchParams();
    if (filters?.sportSlug) params.append('sportSlug', filters.sportSlug);
    if (filters?.limit) params.append('limit', String(filters.limit));
    const query = params.toString() ? `?${params.toString()}` : '';
    return apiService.get<EventDetail[]>(`/api/events/results${query}`);
  }

  async getMyUpcomingEvents(limit?: number): Promise<EventDetail[]> {
    const params = limit ? `?limit=${limit}` : '';
    return apiService.get<EventDetail[]>(`/api/events/my-upcoming${params}`);
  }

  async getEventDetail(eventId: string): Promise<EventDetail> {
    return apiService.get<EventDetail>(`/api/events/${eventId}`);
  }
}

export const eventsService = new EventsService();
