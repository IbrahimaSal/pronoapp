import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LiveStrategy, StrategyType } from '../domain/ports/live.strategy';

// ── WebSocket strategies (SportDevs — kept for future use) ───────────────────
import { SportDevsFootballLiveStrategy }   from './football/sportdevs-football-live.strategy';
import { SportDevsBasketballLiveStrategy } from './basketball/sportdevs-basketball-live.strategy';
import { SportDevsTennisLiveStrategy }     from './tennis/sportdevs-tennis-live.strategy';
import { SportDevsRugbyLiveStrategy }      from './rugby/sportdevs-rugby-live.strategy';

// ── Polling strategies (API-Sports + TheSportsDB) ────────────────────────────
import { ApiSportsFootballPollingStrategy }   from './football/api-sports-football-polling.strategy';
import { ApiSportsBasketballPollingStrategy } from './basketball/api-sports-basketball-polling.strategy';
import { AllSportsTennisPollingStrategy }      from './tennis/allsports-tennis-polling.strategy';
import { ApiSportsRugbyPollingStrategy }      from './rugby/api-sports-rugby-polling.strategy';

@Injectable()
export class StrategyRegistry {
  private readonly logger = new Logger(StrategyRegistry.name);
  private readonly registry: Map<string, LiveStrategy>;

  constructor(
    private readonly config: ConfigService,
    // WebSocket
    wsFootball:   SportDevsFootballLiveStrategy,
    wsBasketball: SportDevsBasketballLiveStrategy,
    wsTennis:     SportDevsTennisLiveStrategy,
    wsRugby:      SportDevsRugbyLiveStrategy,
    // Polling
    pollFootball:   ApiSportsFootballPollingStrategy,
    pollBasketball: ApiSportsBasketballPollingStrategy,
    pollTennis:     AllSportsTennisPollingStrategy,
    pollRugby:      ApiSportsRugbyPollingStrategy,
  ) {
    const mode = (config.get<string>('LIVE_STRATEGY_MODE') ?? 'polling') as StrategyType;
    this.logger.log(`Live strategy mode: ${mode}`);

    const wsMap = new Map<string, LiveStrategy>([
      ['football',   wsFootball],
      ['basketball', wsBasketball],
      ['tennis',     wsTennis],
      ['rugby',      wsRugby],
    ]);

    const pollMap = new Map<string, LiveStrategy>([
      ['football',   pollFootball],
      ['basketball', pollBasketball],
      ['tennis',     pollTennis],
      ['rugby',      pollRugby],
    ]);

    this.registry = mode === 'websocket' ? wsMap : pollMap;
  }

  getLiveStrategy(sport: string): LiveStrategy {
    const strategy = this.registry.get(sport);
    if (!strategy) throw new Error(`No live strategy registered for sport: ${sport}`);
    return strategy;
  }

  getSupportedSports(): string[] {
    return [...this.registry.keys()];
  }
}
