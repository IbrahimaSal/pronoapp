import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AllSportsBasketballGame,
  AllSportsTennisMatch,
} from './mappers/allsports.mapper';

@Injectable()
export class AllSportsApiService {
  private readonly logger = new Logger(AllSportsApiService.name);
  private readonly apiKey: string;
  private readonly base = 'https://apiv2.allsportsapi.com';

  constructor(private readonly config: ConfigService) {
    this.apiKey = this.config.get<string>('ALLSPORTS_API_KEY', '');
  }

  // ── Basketball ────────────────────────────────────────────────────────────

  /** NBA league_key = 766. from/to: "YYYY-MM-DD" */
  async getBasketballFixtures(leagueId: number, from: string, to: string): Promise<AllSportsBasketballGame[]> {
    return this.fetch<AllSportsBasketballGame>(
      'basketball',
      `met=Fixtures&leagueId=${leagueId}&from=${from}&to=${to}`,
    );
  }

  // ── Tennis ────────────────────────────────────────────────────────────────

  /**
   * No league filter — returns all tennis matches in the date range.
   * Filter by country_name === 'Atp Singles' in the caller.
   * ⚠ AllSports tennis only has ~30 days of lookback for historical data.
   */
  async getTennisFixtures(from: string, to: string): Promise<AllSportsTennisMatch[]> {
    return this.fetch<AllSportsTennisMatch>(
      'tennis',
      `met=Fixtures&from=${from}&to=${to}`,
    );
  }

  // ── Generic fetch ─────────────────────────────────────────────────────────

  private async fetch<T>(sport: string, params: string): Promise<T[]> {
    if (!this.apiKey) {
      this.logger.warn('ALLSPORTS_API_KEY not set');
      return [];
    }
    const url = `${this.base}/${sport}/?${params}&APIkey=${this.apiKey}`;
    try {
      this.logger.log(`[allsports/${sport}] ${params}`);
      const res = await globalThis.fetch(url);
      if (!res.ok) {
        this.logger.error(`[allsports/${sport}] ${res.status}`);
        return [];
      }
      const json = (await res.json()) as { success: number; result: T[] | null };
      return json.result ?? [];
    } catch (err: unknown) {
      this.logger.error(`[allsports/${sport}] ${(err as Error).message}`);
      return [];
    }
  }
}
