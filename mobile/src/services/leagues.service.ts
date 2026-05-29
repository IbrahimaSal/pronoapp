import { apiService } from './api.service';
import type { League, LeagueMember, AvailableCompetition, LeagueRuleView, LeagueRuleOverride } from '../types/league.types';

class LeaguesService {
  async createLeague(data: {
    name: string;
    description?: string;
    type?: 'PUBLIC' | 'PRIVATE';
    maxMembers?: number;
    competitionIds?: string[];
  }): Promise<League> {
    return apiService.post<League>('/api/leagues', { ...data, seasonIds: data.competitionIds });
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

  async getAvailableCompetitions(): Promise<AvailableCompetition[]> {
    return apiService.get<AvailableCompetition[]>('/api/leagues/competitions');
  }

  async updateCompetitions(leagueId: string, competitionIds: string[]): Promise<void> {
    await apiService.put(`/api/leagues/${leagueId}/seasons`, { seasonIds: competitionIds });
  }

  async getLeagueRules(leagueId: string): Promise<LeagueRuleView[]> {
    return apiService.get<LeagueRuleView[]>(`/api/leagues/${leagueId}/rules`);
  }

  async updateLeagueRules(leagueId: string, rules: LeagueRuleOverride[]): Promise<LeagueRuleView[]> {
    return apiService.put<LeagueRuleView[]>(`/api/leagues/${leagueId}/rules`, { rules });
  }

  async resetLeagueRules(leagueId: string): Promise<LeagueRuleView[]> {
    return apiService.delete<LeagueRuleView[]>(`/api/leagues/${leagueId}/rules/reset`);
  }
}

export const leaguesService = new LeaguesService();
