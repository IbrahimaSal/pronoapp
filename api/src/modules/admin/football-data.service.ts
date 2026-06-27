import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

const TIER_ONE_CODES = ['PL', 'ELC', 'BL1', 'FL1', 'PD', 'SA', 'DED', 'PPL', 'BSA', 'CL', 'EC', 'WC'] as const;
export type TierOneCode = typeof TIER_ONE_CODES[number];

export interface FdArea { id: number; name: string; code: string; flag: string | null }
export interface FdSeason { id: number; startDate: string; endDate: string; currentMatchday: number | null; winner: unknown }
export interface FdCompetition {
  id: number;
  name: string;
  code: string;
  type: string;
  emblem: string;
  area: FdArea;
  currentSeason: FdSeason;
}

export interface FdStandingRow {
  position: number;
  team: { id: number; name: string; shortName: string; tla: string; crest: string };
  playedGames: number; won: number; draw: number; lost: number; points: number;
  goalsFor: number; goalsAgainst: number; goalDifference: number; form: string | null;
}
export interface FdStandingsTable {
  stage: string; type: string; group: string | null; table: FdStandingRow[];
}
export interface FdStandingsResponse {
  competition: Pick<FdCompetition, 'id' | 'name' | 'code'>;
  season: FdSeason;
  standings: FdStandingsTable[];
}

export interface FdScorer {
  player: { id: number; name: string; nationality: string | null };
  team: { id: number; name: string; shortName: string; tla: string; crest: string };
  goals: number; assists: number | null; penalties: number | null;
}
export interface FdScorersResponse {
  competition: Pick<FdCompetition, 'id' | 'name' | 'code'>;
  season: FdSeason;
  scorers: FdScorer[];
}

const TIER_ONE_CACHE_TTL_MS = 5 * 60 * 1000; // 5 min

@Injectable()
export class FootballDataService {
  private readonly logger = new Logger(FootballDataService.name);
  private readonly http: AxiosInstance;

  // In-memory cache + in-flight deduplication for listTierOne
  private tierOneCache: { data: FdCompetition[]; expiresAt: number } | null = null;
  private tierOneInflight: Promise<FdCompetition[]> | null = null;

  constructor(private readonly config: ConfigService) {
    const key = this.config.get<string>('FOOTBALL_DATA_API_KEY') ?? '';
    this.http = axios.create({
      baseURL: 'https://api.football-data.org/v4',
      headers: { 'X-Auth-Token': key },
      timeout: 15_000,
    });
  }

  private async get<T>(path: string, params?: Record<string, string>, attempt = 0): Promise<T> {
    try {
      const res = await this.http.get<T>(path, { params });
      return res.data;
    } catch (err: any) {
      if (err?.response?.status === 429 && attempt < 3) {
        const rawReset = parseInt(err.response.headers['x-requestcounter-reset'] ?? '60', 10);
        const waitSec  = Number.isFinite(rawReset) && rawReset > 0 ? rawReset : 60;
        this.logger.warn(`Rate limit hit on ${path} (attempt ${attempt + 1}) — waiting ${waitSec}s`);
        await new Promise((r) => setTimeout(r, waitSec * 1_000));
        return this.get<T>(path, params, attempt + 1);
      }
      throw err;
    }
  }

  async getCompetition(code: string): Promise<FdCompetition> {
    return this.get<FdCompetition>(`/competitions/${code}`);
  }

  async listTierOne(): Promise<FdCompetition[]> {
    // Return cached result if still valid
    if (this.tierOneCache && Date.now() < this.tierOneCache.expiresAt) {
      return this.tierOneCache.data;
    }
    // Deduplicate concurrent callers: all wait on the same in-flight promise
    if (this.tierOneInflight) {
      return this.tierOneInflight;
    }
    this.tierOneInflight = this.fetchTierOne().finally(() => {
      this.tierOneInflight = null;
    });
    return this.tierOneInflight;
  }

  private async fetchTierOne(): Promise<FdCompetition[]> {
    const response = await this.get<{ competitions: FdCompetition[] }>('/competitions');
    const codes = new Set<string>(TIER_ONE_CODES);
    const results = (response.competitions ?? []).filter((c) => codes.has(c.code));
    this.tierOneCache = { data: results, expiresAt: Date.now() + TIER_ONE_CACHE_TTL_MS };
    return results;
  }

  async getStandings(code: string): Promise<FdStandingsResponse> {
    return this.get<FdStandingsResponse>(`/competitions/${code}/standings`);
  }

  async getScorers(code: string, limit = 10): Promise<FdScorersResponse> {
    return this.get<FdScorersResponse>(`/competitions/${code}/scorers`, { limit: String(limit) });
  }
}

export { TIER_ONE_CODES };
