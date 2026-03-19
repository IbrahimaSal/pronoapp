import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';

// Config
import appConfig from '../config/app.config';
import redisConfig from '../config/redis.config';
import allsportsConfig from '../config/allsportsapi.config';

// Infrastructure
import { RedisModule } from '../shared/redis/redis.module';

// Workers & queues
import { WorkerModule } from '../worker/worker.module';
import { AllSportsApiModule } from '../allsportsapi/allsportsapi.module';

// REST Modules
import { CompetitionModule } from '../modules/competition/competition.module';
import { FixtureModule } from '../modules/fixture/fixture.module';
import { StandingModule } from '../modules/standing/standing.module';

// Live
import { LiveModule } from '../live/live.module';

// Admin
import { AdminController } from '../admin/admin.controller';
import { BackfillService } from '../admin/backfill.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      load: [appConfig, redisConfig, allsportsConfig],
    }),
    ThrottlerModule.forRoot([{ limit: 60, ttl: 60_000 }]),
    RedisModule,
    AllSportsApiModule,
    WorkerModule,
    CompetitionModule,
    FixtureModule,
    StandingModule,
    LiveModule,
  ],
  controllers: [AdminController],
  providers: [
    BackfillService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
