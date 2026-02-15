import { apiService } from './api.service';
import type { League, LeagueMember } from '../types/league.types';

class LeaguesService {
  async createLeague(data: {
    name: string;
    description?: string;
    type?: 'PUBLIC' | 'PRIVATE';
    maxMembers?: number;
    seasonIds?: string[];
  }): Promise<League> {
    return apiService.post<League>('/api/leagues', data);
  }

  async joinLeague(inviteCode: string): Promise<League> {
    return apiService.post<League>('/api/leagues/join', { inviteCode });
  }

  async getMyLeagues(): Promise<League[]> {
    return apiService.get<League[]>('/api/leagues/me');
  }

  async getLeagueDetail(leagueId: string): Promise<League> {
    return apiService.get<League>(`/api/leagues/${leagueId}`);
  }

  async getLeaderboard(leagueId: string): Promise<LeagueMember[]> {
    return apiService.get<LeagueMember[]>(`/api/leagues/${leagueId}/leaderboard`);
  }

  async leaveLeague(leagueId: string): Promise<void> {
    await apiService.delete(`/api/leagues/${leagueId}/leave`);
  }

  async deleteLeague(leagueId: string): Promise<void> {
    await apiService.delete(`/api/leagues/${leagueId}`);
  }
}

export const leaguesService = new LeaguesService();
