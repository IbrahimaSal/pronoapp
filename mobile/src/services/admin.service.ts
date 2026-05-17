import { apiService } from './api.service';
import { API_CONFIG } from '../config/api.config';

export type CompetitionLiveStatus = 'EN_COURS' | 'A_VENIR' | 'TERMINEE' | 'INCONNU';
export type CompetitionStatus = 'EN_COURS' | 'A_VENIR' | 'TERMINEE' | 'DEJA_AJOUTEE' | 'INCONNU';

export interface ActiveCompetition {
  id: string;
  externalId: string;
  name: string;
  country: string | null;
  logoUrl: string | null;
  sport: string;
  isActive: boolean;
  isLiveTracked: boolean;
  seasonStart: string | null;
  seasonEnd: string | null;
  fixtureCount: number;
  status: CompetitionLiveStatus;
}


export interface SearchResult {
  externalId: string;
  name: string;
  country: string | null;
  logoUrl: string | null;
  sport: string;
  status: CompetitionStatus;
  seasonStart: string | null;
  seasonEnd: string | null;
}


export interface AdminStats {
  usersCount: number;
  competitionsCount: number;
}

class AdminService {
  async getStats(): Promise<AdminStats> {
    return apiService.get<AdminStats>(API_CONFIG.ENDPOINTS.ADMIN.STATS);
  }

  async listCompetitions(): Promise<ActiveCompetition[]> {
    return apiService.get<ActiveCompetition[]>(API_CONFIG.ENDPOINTS.ADMIN.COMPETITIONS);
  }

  async searchCompetitions(sport: string, q?: string): Promise<SearchResult[]> {
    const params = new URLSearchParams({ sport });
    if (q) params.append('q', q);
    return apiService.get<SearchResult[]>(
      `${API_CONFIG.ENDPOINTS.ADMIN.COMPETITIONS_SEARCH}?${params.toString()}`,
    );
  }

  async browseSection(sport: string, q?: string, quick = false, scope?: string): Promise<SearchResult[]> {
    const params = new URLSearchParams({ sport });
    if (q) params.append('q', q);
    if (quick) params.append('quick', 'true');
    if (scope) params.append('scope', scope);
    return apiService.get<SearchResult[]>(
      `${API_CONFIG.ENDPOINTS.ADMIN.COMPETITIONS_SEARCH}?${params.toString()}`,
    );
  }

  async addCompetition(data: {
    externalId: string;
    name: string;
    country?: string;
    sport: string;
    logoUrl?: string;
    seasonStart?: string;
    seasonEnd?: string;
  }): Promise<void> {
    await apiService.post(API_CONFIG.ENDPOINTS.ADMIN.COMPETITIONS, data);
  }

  async removeCompetition(id: string): Promise<void> {
    await apiService.delete(`${API_CONFIG.ENDPOINTS.ADMIN.COMPETITIONS}/${id}`);
  }
}

export const adminService = new AdminService();
