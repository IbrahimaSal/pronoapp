import { apiService } from './api.service';
import type { LeaderboardEntry, UserBadge, Badge } from '@matchflair/shared-types/gamification.types';

class GamificationService {
  async getLeaderboard(
    scope: 'GLOBAL' | 'SPORT' | 'COMPETITION',
    scopeId?: string,
    page = 1,
    limit = 50,
  ): Promise<LeaderboardEntry[]> {
    const params = new URLSearchParams({ scope });
    if (scopeId) params.append('scopeId', scopeId);
    params.append('page', String(page));
    params.append('limit', String(limit));
    return apiService.get<LeaderboardEntry[]>(`/api/leaderboard?${params.toString()}`);
  }

  async getAllBadges(): Promise<Badge[]> {
    return apiService.get<Badge[]>('/api/badges');
  }

  async getMyBadges(): Promise<UserBadge[]> {
    return apiService.get<UserBadge[]>('/api/badges/me');
  }
}

export const gamificationService = new GamificationService();
