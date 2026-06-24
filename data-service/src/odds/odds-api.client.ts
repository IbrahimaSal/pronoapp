import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';
import { OddsEvent } from './team-name-normalizer';

interface OddsOutcome {
  name: string;
  price: number;
}

interface OddsMarket {
  key: string;
  outcomes: OddsOutcome[];
}

interface OddsBookmaker {
  key: string;
  markets: OddsMarket[];
}

interface OddsApiEvent extends OddsEvent {
  bookmakers: OddsBookmaker[];
}

export interface H2HOdds {
  home: number;
  draw: number | null;
  away: number;
}

export interface OddsEventWithH2H extends OddsEvent {
  h2h: H2HOdds | null;
}

@Injectable()
export class OddsApiClient {
  private readonly logger = new Logger(OddsApiClient.name);
  private readonly http: AxiosInstance;

  constructor(private readonly config: ConfigService) {
    this.http = axios.create({
      baseURL: 'https://api.the-odds-api.com/v4',
      timeout: 15_000,
    });
  }

  async getEvents(sportKey: string): Promise<OddsEventWithH2H[]> {
    const apiKey = this.config.get<string>('ODDS_API_KEY');
    if (!apiKey) {
      this.logger.warn('ODDS_API_KEY not configured — skipping odds enrichment');
      return [];
    }

    try {
      const res = await this.http.get<OddsApiEvent[]>(`/sports/${sportKey}/odds`, {
        params: { apiKey, regions: 'eu', markets: 'h2h' },
      });

      return res.data.map((event) => ({
        id:             event.id,
        home_team:      event.home_team,
        away_team:      event.away_team,
        commence_time:  event.commence_time,
        h2h:            this.extractH2HOdds(event),
      }));
    } catch (err: any) {
      this.logger.error(`getEvents(${sportKey}) failed: ${err.message}`);
      return [];
    }
  }

  extractH2HOdds(event: OddsApiEvent): H2HOdds | null {
    const h2hMarkets = event.bookmakers
      .map((b) => b.markets.find((m) => m.key === 'h2h'))
      .filter((m): m is OddsMarket => m !== undefined);

    if (h2hMarkets.length === 0) return null;

    const sums: Record<string, { total: number; count: number }> = {};

    for (const market of h2hMarkets) {
      for (const outcome of market.outcomes) {
        if (!sums[outcome.name]) sums[outcome.name] = { total: 0, count: 0 };
        sums[outcome.name].total += outcome.price;
        sums[outcome.name].count++;
      }
    }

    const avg = (name: string) => {
      const s = sums[name];
      return s ? Math.round((s.total / s.count) * 100) / 100 : null;
    };

    const home = avg(event.home_team);
    const away = avg(event.away_team);
    if (!home || !away) return null;

    // Draw is optional (not available for some markets/sports)
    const drawKey = Object.keys(sums).find((k) => k !== event.home_team && k !== event.away_team);
    const draw = drawKey ? avg(drawKey) : null;

    return { home, draw, away };
  }
}
