import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface AllSportsLiveMatch {
  event_key: number;
  event_first_player: string;   // joueur / équipe 1
  event_second_player: string;  // joueur / équipe 2
  event_final_result: string | null; // ex: "1 - 0" (sets)
  event_game_result: string | null;  // ex: "40 - 15" (jeu en cours)
  event_status: string;              // "Set 1", "Set 2", "Finished", etc.
  event_live: '0' | '1';
  event_winner: string | null;
  league_name: string;
  league_key: number;
  country_name: string;
}

const FINISHED_STATUSES = new Set(['Finished', 'After Extra Time', 'After Penalties', 'Cancelled']);

@Injectable()
export class AllSportsClient {
  private readonly logger = new Logger(AllSportsClient.name);
  private readonly apiKey: string;
  private readonly baseUrl = 'https://apiv2.allsportsapi.com/tennis';

  constructor(private readonly config: ConfigService) {
    this.apiKey = this.config.getOrThrow<string>('ALLSPORTS_API_KEY');
  }

  async fetchLiveTennis(): Promise<AllSportsLiveMatch[]> {
    try {
      const url = `${this.baseUrl}/?met=Livescore&APIkey=${this.apiKey}`;
      const res = await fetch(url);

      if (!res.ok) {
        this.logger.error(`AllSports API ${res.status}`);
        return [];
      }

      const json = (await res.json()) as { success: number; result: AllSportsLiveMatch[] | null };

      if (!json.success || !json.result) return [];
      return json.result;
    } catch (err: unknown) {
      this.logger.error(`AllSports fetch failed: ${(err as Error).message}`);
      return [];
    }
  }

  isFinished(status: string): boolean {
    return FINISHED_STATUSES.has(status);
  }

  /**
   * Parses "6-4, 3-2" into a simple numeric score (sets won).
   * Returns home/away sets won count.
   */
  parseSetsScore(result: string | null): { home: number; away: number } {
    if (!result) return { home: 0, away: 0 };
    const sets = result.split(',').map((s) => s.trim());
    let home = 0, away = 0;
    for (const set of sets) {
      const [h, a] = set.split('-').map(Number);
      if (!isNaN(h) && !isNaN(a)) {
        if (h > a) home++;
        else if (a > h) away++;
      }
    }
    return { home, away };
  }
}
