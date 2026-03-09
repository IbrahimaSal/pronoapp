import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface TheSportsDbMatch {
  idEvent: string;
  strHomeTeam: string;
  strAwayTeam: string;
  intHomeScore: string | null;
  intAwayScore: string | null;
  strStatus: string;
  strLeague: string;
  strTimestamp: string;
}

const FINISHED_STATUSES = new Set(['FT', 'AOT', 'Finished', 'Match Finished']);

@Injectable()
export class TheSportsDbClient {
  private readonly logger = new Logger(TheSportsDbClient.name);
  private readonly apiKey: string;
  private readonly baseUrl = 'https://www.thesportsdb.com/api/v1/json';

  constructor(private readonly config: ConfigService) {
    this.apiKey = this.config.getOrThrow<string>('THESPORTSDB_API_KEY');
  }

  async fetchLiveTennis(): Promise<TheSportsDbMatch[]> {
    try {
      const res = await fetch(
        `${this.baseUrl}/${this.apiKey}/livescore.php?s=Tennis`,
      );
      if (!res.ok) {
        this.logger.error(`TheSportsDB ${res.status}`);
        return [];
      }
      const json = (await res.json()) as { events: TheSportsDbMatch[] | null };
      return json.events ?? [];
    } catch (err: unknown) {
      this.logger.error(`TheSportsDB fetch failed: ${(err as Error).message}`);
      return [];
    }
  }

  isFinished(status: string): boolean {
    return FINISHED_STATUSES.has(status);
  }
}
