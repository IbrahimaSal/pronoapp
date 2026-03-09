import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiSportsGame,
  ApiSportsTeam,
  normalizeBasketballGame,
  normalizeRugbyGame,
  normalizeTeam,
  TheSportsDbEvent,
} from './mappers/api-sports-multi.mapper';

type MultiSport = 'basketball' | 'rugby';

const BASE_URLS: Record<MultiSport, string> = {
  basketball: 'https://v1.basketball.api-sports.io',
  rugby:      'https://v1.rugby.api-sports.io',
};

const normalizers: Record<MultiSport, (r: Record<string, unknown>) => ApiSportsGame> = {
  basketball: normalizeBasketballGame,
  rugby:      normalizeRugbyGame,
};

// Shared budget: 100 req/day per sport domain (independent counters)
const DAILY_LIMIT = 100;

@Injectable()
export class ApiSportsMultiService {
  private readonly logger = new Logger(ApiSportsMultiService.name);
  private readonly apiKey: string;
  private readonly counters: Record<MultiSport, number> = { basketball: 0, rugby: 0 };
  private resetAt: Date = this.nextMidnight();

  constructor(private readonly config: ConfigService) {
    this.apiKey = this.config.get<string>('API_FOOTBALL_KEY', '');
  }

  private nextMidnight(): Date {
    const d = new Date();
    d.setUTCHours(24, 0, 0, 0);
    return d;
  }

  private canRequest(sport: MultiSport): boolean {
    if (new Date() >= this.resetAt) {
      this.counters.basketball = 0;
      this.counters.rugby = 0;
      this.resetAt = this.nextMidnight();
    }
    return this.counters[sport] < DAILY_LIMIT;
  }

  private async fetch<T>(sport: MultiSport, path: string): Promise<T[]> {
    if (!this.apiKey) { this.logger.warn('API_FOOTBALL_KEY not set'); return []; }
    if (!this.canRequest(sport)) { this.logger.warn(`[${sport}] daily limit reached`); return []; }

    const url = `${BASE_URLS[sport]}${path}`;
    try {
      this.counters[sport]++;
      this.logger.log(`[${sport}] req #${this.counters[sport]}: ${path}`);
      const res = await globalThis.fetch(url, { headers: { 'x-apisports-key': this.apiKey } });
      if (!res.ok) { this.logger.error(`[${sport}] ${res.status} ${url}`); return []; }
      const json = (await res.json()) as { response: T[] };
      return json.response ?? [];
    } catch (err: unknown) {
      this.logger.error(`[${sport}] fetch error: ${(err as Error).message}`);
      return [];
    }
  }

  // ── Games ─────────────────────────────────────────────────────────────────

  async getGamesByDate(sport: MultiSport, date: string): Promise<ApiSportsGame[]> {
    const raw = await this.fetch<Record<string, unknown>>(sport, `/games?date=${date}`);
    return raw.map(normalizers[sport]);
  }

  async getGamesBySeason(sport: MultiSport, leagueId: number, season: string): Promise<ApiSportsGame[]> {
    const raw = await this.fetch<Record<string, unknown>>(sport, `/games?league=${leagueId}&season=${season}`);
    return raw.map(normalizers[sport]);
  }

  // ── Teams ─────────────────────────────────────────────────────────────────

  async getTeams(sport: MultiSport, leagueId: number, season: string): Promise<ApiSportsTeam[]> {
    const raw = await this.fetch<Record<string, unknown>>(sport, `/teams?league=${leagueId}&season=${season}`);
    return raw.map(normalizeTeam);
  }

  getRemainingRequests(sport: MultiSport): number {
    return Math.max(0, DAILY_LIMIT - this.counters[sport]);
  }
}

// ── TheSportsDB (free, no key) ─────────────────────────────────────────────
@Injectable()
export class TheSportsDbApiService {
  private readonly logger = new Logger(TheSportsDbApiService.name);
  // key=3 = public demo key (free tier, no registration)
  private readonly base = 'https://www.thesportsdb.com/api/v1/json/3';

  async getPastEvents(leagueId: number): Promise<TheSportsDbEvent[]> {
    return this.get(`/eventspastleague.php?id=${leagueId}`);
  }

  async getNextEvents(leagueId: number): Promise<TheSportsDbEvent[]> {
    return this.get(`/eventsnextleague.php?id=${leagueId}`);
  }

  private async get(path: string): Promise<TheSportsDbEvent[]> {
    try {
      const res = await globalThis.fetch(`${this.base}${path}`);
      if (!res.ok) { this.logger.error(`TheSportsDB ${res.status} ${path}`); return []; }
      const json = (await res.json()) as { events: TheSportsDbEvent[] | null };
      return json.events ?? [];
    } catch (err: unknown) {
      this.logger.error(`TheSportsDB error: ${(err as Error).message}`);
      return [];
    }
  }
}
