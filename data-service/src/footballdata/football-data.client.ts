import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';
import {
  FdCompetition,
  FdMatch,
  FdMatchesResponse,
  FdScorersResponse,
  FdStandingsResponse,
} from './football-data.types';

const TIER_ONE_CODES = ['PL', 'ELC', 'BL1', 'FL1', 'PD', 'SA', 'DED', 'PPL', 'BSA', 'CL', 'EC', 'WC'] as const;
const BASE_URL = 'https://api.football-data.org/v4';

// Simple token-bucket: max 10 calls/minute, fills at 10/60s rate
class RateLimiter {
  private tokens: number;
  private readonly maxTokens = 10;
  private lastRefill = Date.now();

  constructor() {
    this.tokens = this.maxTokens;
  }

  async acquire(): Promise<void> {
    this.refill();
    if (this.tokens > 0) {
      this.tokens--;
      return;
    }
    // Sleep one token-refill interval, then re-enter (handles concurrent waiters correctly)
    await new Promise((r) => setTimeout(r, 6_000));
    return this.acquire();
  }

  private refill(): void {
    const now = Date.now();
    const elapsed = (now - this.lastRefill) / 1000;
    const gained = Math.floor(elapsed * (10 / 60));
    if (gained > 0) {
      this.tokens = Math.min(this.maxTokens, this.tokens + gained);
      this.lastRefill = now;
    }
  }
}

@Injectable()
export class FootballDataClient {
  private readonly logger = new Logger(FootballDataClient.name);
  private readonly http: AxiosInstance;
  private readonly limiter = new RateLimiter();

  constructor(private readonly config: ConfigService) {
    const key = this.config.get<string>('FOOTBALL_DATA_API_KEY') ?? '';
    this.http = axios.create({
      baseURL: BASE_URL,
      headers: { 'X-Auth-Token': key },
      timeout: 15_000,
    });
  }

  private async get<T>(path: string, params?: Record<string, string>, attempt = 0): Promise<T> {
    await this.limiter.acquire();
    try {
      const res = await this.http.get<T>(path, { params });
      return res.data;
    } catch (err: any) {
      if (err?.response?.status === 429 && attempt < 3) {
        const rawReset = parseInt(err.response.headers['x-requestcounter-reset'] ?? '60', 10);
        const resetIn  = Number.isFinite(rawReset) && rawReset > 0 ? rawReset : 60;
        this.logger.warn(`Rate limit hit (attempt ${attempt + 1}) — waiting ${resetIn}s`);
        await new Promise((r) => setTimeout(r, resetIn * 1_000));
        return this.get<T>(path, params, attempt + 1);
      }
      throw err;
    }
  }

  async getCompetition(code: string): Promise<FdCompetition> {
    return this.get<FdCompetition>(`/competitions/${code}`);
  }

  async getMatches(
    code: string,
    dateFrom: string,
    dateTo: string,
    status?: string,
  ): Promise<FdMatch[]> {
    const params: Record<string, string> = { dateFrom, dateTo };
    if (status) params.status = status;
    const res = await this.get<FdMatchesResponse>(`/competitions/${code}/matches`, params);
    return res.matches ?? [];
  }

  async getMatch(id: number): Promise<FdMatch> {
    return this.get<FdMatch>(`/matches/${id}`);
  }

  async getStandings(code: string): Promise<FdStandingsResponse> {
    return this.get<FdStandingsResponse>(`/competitions/${code}/standings`);
  }

  async getScorers(code: string, limit = 10): Promise<FdScorersResponse> {
    return this.get<FdScorersResponse>(`/competitions/${code}/scorers`, {
      limit: String(limit),
    });
  }

  async listTierOne(): Promise<FdCompetition[]> {
    const results: FdCompetition[] = [];
    for (const code of TIER_ONE_CODES) {
      try {
        const comp = await this.getCompetition(code);
        results.push(comp);
      } catch (err: any) {
        this.logger.warn(`listTierOne: failed to fetch ${code} — ${err.message}`);
      }
    }
    return results;
  }
}

export { TIER_ONE_CODES };
