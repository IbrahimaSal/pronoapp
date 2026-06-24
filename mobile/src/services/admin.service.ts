import { apiService } from './api.service';
import { API_CONFIG } from '../config/api.config';

export interface AdminUser {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  role: 'USER' | 'ADMIN' | 'SUPERADMIN';
  isSuspended: boolean;
  xp?: number;
  level?: number;
  createdAt: string;
}

export interface AdminUserList {
  data: AdminUser[];
  total: number;
  page: number;
  limit: number;
}

export type CompetitionLiveStatus = 'EN_COURS' | 'A_VENIR' | 'TERMINEE' | 'INCONNU';
export type CompetitionStatus = 'EN_COURS' | 'A_VENIR' | 'TERMINEE' | 'DEJA_AJOUTEE' | 'INCONNU';

export interface ActiveCompetition {
  id: string;
  externalId: string;
  seasonYear: number;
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
  seasonYear: number;
}


export interface AdminStats {
  usersCount: number;
  competitionsCount: number;
}

export interface AdminScoringRule {
  id: string;
  key: string;
  label: string;
  description: string | null;
  category: string;
  sportSlug: string | null;
  defaultPoints: number;
  minPoints: number;
  maxPoints: number;
  isEnabled: boolean;
  isDefault: boolean;
  leagueCount: number;
}

export type BadgeRarity = 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';

export interface AdminBadge {
  id: string;
  name: string;
  description: string;
  iconUrl: string | null;
  sportSlug: string | null;
  condition: Record<string, unknown>;
  rarity: BadgeRarity;
  isActive: boolean;
  unlockCount: number;
  createdAt: string;
}

export interface AdminBadgePayload {
  name: string;
  description: string;
  iconUrl?: string | null;
  sportSlug?: string | null;
  condition: Record<string, unknown>;
  rarity: BadgeRarity;
  isActive?: boolean;
}

export interface AdminBadgeDeleteResult {
  softDeleted: boolean;
}

export interface GlobalSetting {
  id: string;
  key: string;
  value: unknown;
  label: string | null;
  description: string | null;
  category: string | null;
  valueType: 'integer' | 'boolean' | 'decimal' | 'select' | null;
  minValue: unknown;
  maxValue: unknown;
  options: unknown;
  isPublic: boolean;
  updatedAt: string;
  updaterName: string | null;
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
    sport: string;
    seasonYear: number;
  }): Promise<void> {
    await apiService.post(API_CONFIG.ENDPOINTS.ADMIN.COMPETITIONS, data);
  }

  async removeCompetition(id: string): Promise<void> {
    await apiService.delete(`${API_CONFIG.ENDPOINTS.ADMIN.COMPETITIONS}/${id}`);
  }

  async listUsers(q?: string, page = 1): Promise<AdminUserList> {
    const params = new URLSearchParams({ page: String(page) });
    if (q) params.append('q', q);
    return apiService.get<AdminUserList>(`${API_CONFIG.ENDPOINTS.ADMIN.USERS}?${params.toString()}`);
  }

  async getUser(id: string): Promise<AdminUser> {
    return apiService.get<AdminUser>(`${API_CONFIG.ENDPOINTS.ADMIN.USERS}/${id}`);
  }

  async patchUser(id: string, dto: { username?: string; email?: string; isSuspended?: boolean }): Promise<void> {
    await apiService.patch(`${API_CONFIG.ENDPOINTS.ADMIN.USERS}/${id}`, dto);
  }

  async patchUserRole(id: string, role: 'USER' | 'ADMIN'): Promise<void> {
    await apiService.patch(`${API_CONFIG.ENDPOINTS.ADMIN.USERS}/${id}/role`, { role });
  }

  async listScoringRules(): Promise<AdminScoringRule[]> {
    return apiService.get('/api/admin/scoring/rules');
  }

  async patchScoringRule(id: string, dto: { isEnabled?: boolean; defaultPoints?: number; isDefault?: boolean }): Promise<void> {
    await apiService.patch(`/api/admin/scoring/rules/${id}`, dto);
  }

  async getAdminSettings(): Promise<GlobalSetting[]> {
    return apiService.get('/api/admin/scoring/settings');
  }

  async putSettings(updates: { key: string; value: unknown }[]): Promise<GlobalSetting[]> {
    return apiService.put('/api/admin/scoring/settings', { updates });
  }

  async listBadges(): Promise<AdminBadge[]> {
    return apiService.get('/api/admin/badges');
  }

  async createBadge(dto: AdminBadgePayload): Promise<AdminBadge> {
    return apiService.post('/api/admin/badges', dto);
  }

  async patchBadge(id: string, dto: Partial<AdminBadgePayload>): Promise<void> {
    await apiService.patch(`/api/admin/badges/${id}`, dto);
  }

  async deleteBadge(id: string): Promise<AdminBadgeDeleteResult> {
    return apiService.delete(`/api/admin/badges/${id}`);
  }
}

export const adminService = new AdminService();
