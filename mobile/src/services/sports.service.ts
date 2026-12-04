import { apiService } from './api.service';
import type { Sport, Competition, Season } from '@matchflair/shared-types/sport.types';

class SportsService {
  async getSports(): Promise<Sport[]> {
    return apiService.get<Sport[]>('/api/sports');
  }

  async getSportBySlug(slug: string): Promise<Sport> {
    return apiService.get<Sport>(`/api/sports/${slug}`);
  }

  async getCompetitions(sportId?: string): Promise<Competition[]> {
    const params = sportId ? `?sportId=${sportId}` : '';
    return apiService.get<Competition[]>(`/api/competitions${params}`);
  }

  async getCompetition(id: string): Promise<Competition> {
    return apiService.get<Competition>(`/api/competitions/${id}`);
  }

  async getSeasons(competitionId: string): Promise<Season[]> {
    return apiService.get<Season[]>(`/api/competitions/${competitionId}/seasons`);
  }
}

export const sportsService = new SportsService();
