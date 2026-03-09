import { Injectable, Logger } from '@nestjs/common';
import { ApiKeyPool } from '../key-pool/api-key-pool';

type ApiSportsDomain = 'football' | 'basketball' | 'rugby';

const BASE_URLS: Record<ApiSportsDomain, string> = {
  football:   'https://v3.football.api-sports.io',
  basketball: 'https://v1.basketball.api-sports.io',
  rugby:      'https://v1.rugby.api-sports.io',
};

const LIVE_PATHS: Record<ApiSportsDomain, string> = {
  football:   '/fixtures?live=all',
  basketball: '/games?live=all',
  rugby:      '/games?live=all',
};

export interface ApiSportsLiveMatch {
  id: number;
  status: { short: string; elapsed: number | null };
  homeTeam: { id: number; name: string };
  awayTeam: { id: number; name: string };
  homeScore: number | null;
  awayScore: number | null;
  competitionId: number;
  competitionName: string;
}

@Injectable()
export class ApiSportsClient {
  private readonly logger = new Logger(ApiSportsClient.name);

  constructor(private readonly pool: ApiKeyPool) {}

  /**
   * Fetches all currently live matches for a sport in a single request.
   * Returns [] if no key is available or the request fails.
   */
  async fetchLiveMatches(sport: ApiSportsDomain): Promise<ApiSportsLiveMatch[]> {
    const key = this.pool.getBestKey(sport);
    if (!key) {
      this.logger.warn(`[${sport}] No API key available — skipping poll`);
      return [];
    }

    const url = `${BASE_URLS[sport]}${LIVE_PATHS[sport]}`;
    try {
      const res = await fetch(url, {
        headers: { 'x-apisports-key': key.apiKey },
      });
      this.pool.track(key.id, sport);

      if (!res.ok) {
        this.logger.error(`[${sport}] API-Sports ${res.status}: ${url}`);
        return [];
      }

      const json = (await res.json()) as { response: unknown[] };
      return this.normalize(sport, json.response ?? []);
    } catch (err: unknown) {
      this.logger.error(`[${sport}] fetch error: ${(err as Error).message}`);
      return [];
    }
  }

  /**
   * Fetches today's fixture count for budget planning (1 req/sport at day start).
   */
  async fetchTodayFixtureCount(sport: ApiSportsDomain): Promise<number> {
    const key = this.pool.getBestKey(sport);
    if (!key) return 0;

    const today = new Date().toISOString().split('T')[0];
    const paths: Record<ApiSportsDomain, string> = {
      football:   `/fixtures?date=${today}`,
      basketball: `/games?date=${today}`,
      rugby:      `/games?date=${today}`,
    };

    try {
      const res = await fetch(`${BASE_URLS[sport]}${paths[sport]}`, {
        headers: { 'x-apisports-key': key.apiKey },
      });
      this.pool.track(key.id, sport);
      if (!res.ok) return 0;
      const json = (await res.json()) as { results: number };
      return json.results ?? 0;
    } catch {
      return 0;
    }
  }

  private normalize(sport: ApiSportsDomain, raw: unknown[]): ApiSportsLiveMatch[] {
    return sport === 'football'
      ? raw.map((r) => this.normalizeFootball(r as Record<string, unknown>))
      : raw.map((r) => this.normalizeGame(r as Record<string, unknown>));
  }

  private normalizeFootball(r: Record<string, unknown>): ApiSportsLiveMatch {
    const fixture = r['fixture'] as Record<string, unknown>;
    const teams   = r['teams']   as Record<string, Record<string, unknown>>;
    const goals   = r['goals']   as Record<string, number | null>;
    const league  = r['league']  as Record<string, unknown>;
    const status  = fixture['status'] as Record<string, unknown>;

    return {
      id:              fixture['id'] as number,
      status:          { short: status['short'] as string, elapsed: status['elapsed'] as number | null },
      homeTeam:        { id: teams['home']['id'] as number, name: teams['home']['name'] as string },
      awayTeam:        { id: teams['away']['id'] as number, name: teams['away']['name'] as string },
      homeScore:       goals['home'],
      awayScore:       goals['away'],
      competitionId:   league['id'] as number,
      competitionName: league['name'] as string,
    };
  }

  private normalizeGame(r: Record<string, unknown>): ApiSportsLiveMatch {
    const teams  = r['teams']  as Record<string, Record<string, unknown>>;
    const scores = r['scores'] as Record<string, Record<string, number | null>> | undefined;
    const league = r['league'] as Record<string, unknown>;
    const status = r['status'] as Record<string, unknown>;

    return {
      id:              r['id'] as number,
      status:          { short: status['short'] as string, elapsed: status['elapsed'] as number | null },
      homeTeam:        { id: teams['home']['id'] as number, name: teams['home']['name'] as string },
      awayTeam:        { id: teams['away']['id'] as number, name: teams['away']['name'] as string },
      homeScore:       scores?.['home']?.['total'] ?? null,
      awayScore:       scores?.['away']?.['total'] ?? null,
      competitionId:   league['id'] as number,
      competitionName: league['name'] as string,
    };
  }
}
