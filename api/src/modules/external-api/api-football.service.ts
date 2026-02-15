import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';
import { ApiFootballTeam, ApiFootballFixture } from './mappers/api-football.mapper';

@Injectable()
export class ApiFootballService {
  private readonly logger = new Logger(ApiFootballService.name);
  private readonly client: AxiosInstance;
  private requestCount = 0;
  private requestCountResetAt: Date;
  private readonly maxRequestsPerDay = 100;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('API_FOOTBALL_KEY', '');
    const baseURL = this.configService.get<string>(
      'API_FOOTBALL_BASE_URL',
      'https://v3.football.api-sports.io',
    );

    this.client = axios.create({
      baseURL,
      headers: {
        'x-apisports-key': apiKey,
      },
      timeout: 10000,
    });

    this.requestCountResetAt = this.getNextMidnight();
  }

  private getNextMidnight(): Date {
    const d = new Date();
    d.setUTCHours(24, 0, 0, 0);
    return d;
  }

  private checkRateLimit(): boolean {
    if (new Date() >= this.requestCountResetAt) {
      this.requestCount = 0;
      this.requestCountResetAt = this.getNextMidnight();
    }
    return this.requestCount < this.maxRequestsPerDay;
  }

  private async request<T>(endpoint: string, params: Record<string, string | number>): Promise<T | null> {
    if (!this.checkRateLimit()) {
      this.logger.warn('Daily API rate limit reached (100 requests). Skipping request.');
      return null;
    }

    const apiKey = this.configService.get<string>('API_FOOTBALL_KEY', '');
    if (!apiKey) {
      this.logger.warn('API_FOOTBALL_KEY not configured. Skipping API call.');
      return null;
    }

    try {
      this.requestCount++;
      this.logger.log(`API-Football request #${this.requestCount}: ${endpoint} ${JSON.stringify(params)}`);

      const response = await this.client.get(endpoint, { params });
      return response.data?.response ?? null;
    } catch (error) {
      this.logger.error(`API-Football error: ${endpoint}`, error?.message || error);
      return null;
    }
  }

  async getTeams(leagueId: number, season: number): Promise<ApiFootballTeam[] | null> {
    return this.request<ApiFootballTeam[]>('/teams', { league: leagueId, season });
  }

  async getFixtures(leagueId: number, season: number): Promise<ApiFootballFixture[] | null> {
    return this.request<ApiFootballFixture[]>('/fixtures', { league: leagueId, season });
  }

  async getFixturesByDate(date: string): Promise<ApiFootballFixture[] | null> {
    return this.request<ApiFootballFixture[]>('/fixtures', { date });
  }

  async getFixturesLive(): Promise<ApiFootballFixture[] | null> {
    return this.request<ApiFootballFixture[]>('/fixtures', { live: 'all' });
  }

  getRemainingRequests(): number {
    if (new Date() >= this.requestCountResetAt) {
      return this.maxRequestsPerDay;
    }
    return Math.max(0, this.maxRequestsPerDay - this.requestCount);
  }
}
