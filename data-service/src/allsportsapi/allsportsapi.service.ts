import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

export type SportType = 'FOOTBALL' | 'BASKETBALL' | 'TENNIS';

export interface RawFixture {
  event_key: string;
  event_date: string;
  event_time: string;
  event_home_team: string;
  event_away_team: string;
  event_home_team_logo?: string;
  event_away_team_logo?: string;
  home_team_logo?: string;   // football uniquement
  away_team_logo?: string;   // football uniquement
  event_final_result: string;
  event_live_result?: string;
  event_status: string;
  event_live: string;
  league_name?: string;
  league_key?: string;
  league_season?: string; // e.g. "2025/2026", "2025-2026", "2026"
  league_country?: string;
  league_logo?: string;
  country_name?: string;
  event_round?: string;   // "Round 5" / "Matchday 5" etc.
  // Football extras
  event_halftime_result?: string;
  goalscorers?: GoalScorer[];
  cards?: Card[];
  lineups?: Record<string, unknown>;
  // Basketball: Record<string, string[]> — Tennis: TennisSet[] — cast in adapter
  scores?: unknown;
  // Tennis extras
  event_sets?: TennisSet[];
  event_first_player_logo?: string;
  event_second_player_logo?: string;
  pointbypoint?: Array<{
    set_number: string;
    number_game: string;
    player_served: string | null;
    serve_winner: string | null;
    serve_lost: string | null;
    score: string;
    points: Array<{
      number_point: string;
      score: string;
      break_point: string | null;
      set_point: string | null;
      match_point: string | null;
    }>;
  }>;
  [key: string]: unknown;
}

export interface GoalScorer {
  time: string;
  home_scorer: string;
  away_scorer: string;
  home_scorer_id?: string;
  away_scorer_id?: string;
  score?: string;
  info?: string;
}

export interface Card {
  time: string;
  home_fault: string;
  away_fault: string;
  card?: string;
  home_player_id?: string;
  away_player_id?: string;
}

export interface TennisSet {
  score_first:  string;
  score_second: string;
  score_set:    string;
}

interface AllSportsResponse {
  success: number;
  result: RawFixture[];
}

const SPORT_PATHS: Record<SportType, string> = {
  FOOTBALL: 'football',
  BASKETBALL: 'basketball',
  TENNIS: 'tennis',
};

@Injectable()
export class AllSportsApiService {
  private readonly logger = new Logger(AllSportsApiService.name);
  private readonly baseUrl: string;
  private readonly footballKey: string;
  private readonly basketTennisKey: string;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    this.baseUrl = this.config.get<string>('allsports.baseUrl', 'https://apiv2.allsportsapi.com');
    this.footballKey = this.config.get<string>('allsports.footballKey', '');
    this.basketTennisKey = this.config.get<string>('allsports.basketTennisKey', '');
  }

  private keyFor(sport: SportType): string {
    switch (sport) {
      case 'FOOTBALL':   return this.footballKey;
      case 'BASKETBALL':
      case 'TENNIS':     return this.basketTennisKey;
      default: {
        const _exhaustive: never = sport;
        throw new Error(`keyFor: sport non géré: ${_exhaustive}`);
      }
    }
  }

  async getFixtures(sport: SportType, from: string, to?: string): Promise<RawFixture[]> {
    const path = SPORT_PATHS[sport];
    const params: Record<string, string> = {
      met: 'Fixtures',
      APIkey: this.keyFor(sport),
      from,
      to: to ?? from,
    };

    try {
      const url = `${this.baseUrl}/${path}/`;
      const response = await firstValueFrom(
        this.http.get<AllSportsResponse>(url, { params }),
      );
      const result = response.data?.result ?? [];
      return Array.isArray(result) ? result.filter((r: any) => r?.event_key != null) : [];
    } catch (err) {
      this.logger.warn(`getFixtures(${sport}, ${from}, ${to}) failed: ${err.message}`);
      return [];
    }
  }

  async getLivescore(sport: SportType): Promise<RawFixture[]> {
    const path = SPORT_PATHS[sport];
    const params: Record<string, string> = {
      met: 'Livescore',
      APIkey: this.keyFor(sport),
    };

    try {
      const url = `${this.baseUrl}/${path}/`;
      const response = await firstValueFrom(
        this.http.get<AllSportsResponse>(url, { params }),
      );
      const result = response.data?.result ?? [];
      return Array.isArray(result) ? result.filter((r: any) => r?.event_key != null) : [];
    } catch (err) {
      this.logger.warn(`getLivescore(${sport}) failed: ${err.message}`);
      return [];
    }
  }

  async getFixturesByLeague(sport: SportType, leagueId: string, from: string, to: string): Promise<RawFixture[]> {
    const path = SPORT_PATHS[sport];
    const params: Record<string, string> = {
      met: 'Fixtures',
      APIkey: this.keyFor(sport),
      leagueId,
      from,
      to,
    };

    try {
      const url = `${this.baseUrl}/${path}/`;
      const response = await firstValueFrom(
        this.http.get<AllSportsResponse>(url, { params }),
      );
      const result = response.data?.result ?? [];
      return Array.isArray(result) ? result.filter((r: any) => r?.event_key != null) : [];
    } catch (err) {
      this.logger.warn(`getFixturesByLeague(${sport}, ${leagueId}, ${from}→${to}) failed: ${err.message}`);
      return [];
    }
  }

  async getFixtureById(sport: SportType, matchId: string): Promise<RawFixture | null> {
    const path = SPORT_PATHS[sport];
    const params: Record<string, string> = {
      met: 'Fixtures',
      APIkey: this.keyFor(sport),
      matchId,
    };

    try {
      const url = `${this.baseUrl}/${path}/`;
      const response = await firstValueFrom(
        this.http.get<AllSportsResponse>(url, { params }),
      );
      const results = response.data?.result ?? [];
      return results[0] ?? null;
    } catch (err) {
      this.logger.warn(`getFixtureById(${sport}, ${matchId}) failed: ${err.message}`);
      return null;
    }
  }
}
