import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { SchedulerService } from './scheduler.service';
import { PresenceService } from '../shared/presence/presence.service';
import { CatchUpService } from './catch-up.service';
import { BootstrapCalendarSyncService } from './bootstrap-calendar-sync.service';
import { BackfillService } from '../admin/backfill.service';
import { AllSportsApiModule } from '../allsportsapi/allsportsapi.module';
import { PrismaService } from '../shared/prisma/prisma.service';
import { FootballAdapter } from './adapters/football.adapter';
import { BasketballAdapter } from './adapters/basketball.adapter';
import { TennisAdapter } from './adapters/tennis.adapter';
import { AdapterRegistry } from './adapters/adapter.registry';
import { FixtureStateMachine } from './state-machine/fixture.state-machine';
import { FixtureUpsertService } from './fixture-upsert.service';
import { SyncDailyConsumer } from './consumers/sync-daily.consumer';
import { LivescoreConsumer } from './consumers/livescore.consumer';
import { FixtureEnrichmentConsumer } from './consumers/fixture-enrichment.consumer';
import { StaleResolverConsumer } from './consumers/stale-resolver.consumer';
import { BackfillSingleConsumer } from './consumers/backfill-single.consumer';
import { JobProducer } from './producers/job.producer';
import { FixtureRepository } from './repositories/fixture.repository';
import { SyncLogRepository } from './repositories/sync-log.repository';

const QUEUES = ['sync-daily', 'livescore', 'stale-resolver', 'fixture-enrichment', 'backfill-single'];

@Module({
  imports: [
    AllSportsApiModule,
    ScheduleModule.forRoot(),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get<string>('redis.host', 'localhost'),
          port: config.get<number>('redis.port', 6379),
          password: config.get<string>('redis.password') || undefined,
        },
        defaultJobOptions: {
          attempts: 4,
          backoff: { type: 'exponential', delay: 1000 },
          removeOnComplete: true,
          removeOnFail: 100,
        },
      }),
    }),
    ...QUEUES.map((name) => BullModule.registerQueue({ name })),
  ],
  providers: [
    PrismaService,
    FixtureRepository,
    SyncLogRepository,
    FootballAdapter,
    BasketballAdapter,
    TennisAdapter,
    AdapterRegistry,
    FixtureStateMachine,
    FixtureUpsertService,
    SyncDailyConsumer,
    LivescoreConsumer,
    StaleResolverConsumer,
    FixtureEnrichmentConsumer,
    JobProducer,
    PresenceService,
    CatchUpService,
    BootstrapCalendarSyncService,
    SchedulerService,
    BackfillService,
    BackfillSingleConsumer,
  ],
  exports: [JobProducer, PrismaService, FixtureRepository, SyncLogRepository, AdapterRegistry, FixtureStateMachine, FixtureUpsertService, BackfillService],
})
export class WorkerModule {}
