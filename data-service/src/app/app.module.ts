import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';

// Core
import { RedisModule } from '../core/redis/redis.module';

// Shared — existing
import { SportDevsClient } from '../shared/sportdevs/sportdevs.client';
import { SportDevsAuth }   from '../shared/sportdevs/sportdevs.auth';
import { RequestGovernor } from '../shared/request-governor';

// Shared — new
import { ApiKeyPool }          from '../shared/key-pool/api-key-pool';
import { DailyBudgetPlanner }  from '../shared/budget/daily-budget-planner';
import { ApiSportsClient }     from '../shared/providers/api-sports.client';
import { AllSportsClient }      from '../shared/providers/allsports.client';

// Translators
import { FootballTranslator }   from '../strategies/football/football.translator';
import { BasketballTranslator } from '../strategies/basketball/basketball.translator';
import { TennisTranslator }     from '../strategies/tennis/tennis.translator';
import { RugbyTranslator }      from '../strategies/rugby/rugby.translator';

// WebSocket live strategies (SportDevs — kept)
import { SportDevsFootballLiveStrategy }   from '../strategies/football/sportdevs-football-live.strategy';
import { SportDevsBasketballLiveStrategy } from '../strategies/basketball/sportdevs-basketball-live.strategy';
import { SportDevsTennisLiveStrategy }     from '../strategies/tennis/sportdevs-tennis-live.strategy';
import { SportDevsRugbyLiveStrategy }      from '../strategies/rugby/sportdevs-rugby-live.strategy';

// Polling live strategies (new)
import { ApiSportsFootballPollingStrategy }   from '../strategies/football/api-sports-football-polling.strategy';
import { ApiSportsBasketballPollingStrategy } from '../strategies/basketball/api-sports-basketball-polling.strategy';
import { AllSportsTennisPollingStrategy }      from '../strategies/tennis/allsports-tennis-polling.strategy';
import { ApiSportsRugbyPollingStrategy }      from '../strategies/rugby/api-sports-rugby-polling.strategy';

// Registries
import { StrategyRegistry }   from '../strategies/strategy.registry';
import { TranslatorRegistry } from '../strategies/translator.registry';

// Handlers
import { LiveCacheHandler } from '../handlers/live-cache.handler';
import { TimelineHandler }  from '../handlers/timeline.handler';
import { WsRelayHandler }   from '../handlers/ws-relay.handler';

// WebSocket gateway
import { LiveGateway } from '../websocket/ws.gateway';

// Sync & Admin
import { LiveSyncService }   from '../sync/live-sync.service';
import { AdminController }   from '../admin/admin.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    ScheduleModule.forRoot(),
    RedisModule,
  ],
  controllers: [AdminController],
  providers: [
    // ── Shared: existing ──────────────────────────────────────────────────
    SportDevsClient,
    SportDevsAuth,
    RequestGovernor,

    // ── Shared: new ───────────────────────────────────────────────────────
    ApiKeyPool,
    DailyBudgetPlanner,
    ApiSportsClient,
    AllSportsClient,

    // ── Translators ───────────────────────────────────────────────────────
    FootballTranslator,
    BasketballTranslator,
    TennisTranslator,
    RugbyTranslator,

    // ── WebSocket strategies (SportDevs) ──────────────────────────────────
    SportDevsFootballLiveStrategy,
    SportDevsBasketballLiveStrategy,
    SportDevsTennisLiveStrategy,
    SportDevsRugbyLiveStrategy,

    // ── Polling strategies (API-Sports + TheSportsDB) ─────────────────────
    ApiSportsFootballPollingStrategy,
    ApiSportsBasketballPollingStrategy,
    AllSportsTennisPollingStrategy,
    ApiSportsRugbyPollingStrategy,

    // ── Registries ────────────────────────────────────────────────────────
    StrategyRegistry,
    TranslatorRegistry,

    // ── Handlers ──────────────────────────────────────────────────────────
    LiveCacheHandler,
    TimelineHandler,
    WsRelayHandler,

    // ── WebSocket gateway ─────────────────────────────────────────────────
    LiveGateway,

    // ── Sync ──────────────────────────────────────────────────────────────
    LiveSyncService,
  ],
})
export class AppModule {}
