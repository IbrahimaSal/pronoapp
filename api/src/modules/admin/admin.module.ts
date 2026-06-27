import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { PrismaModule } from '../../prisma/prisma.module';
import { RedisModule } from '../../core/redis/redis.module';
import { AdminController } from './admin.controller';
import { AdminCompetitionsService } from './admin-competitions.service';
import { AdminUsersService } from './admin-users.service';
import { AdminScoringService } from './admin-scoring.service';
import { AdminBadgesService } from './admin-badges.service';
import { FootballDataService } from './football-data.service';
import { StandingsController } from './standings.controller';

@Module({
  imports: [
    PrismaModule,
    ConfigModule,
    RedisModule,
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get<string>('REDIS_HOST', 'localhost'),
          port: config.get<number>('REDIS_PORT', 6379),
          password: config.get<string>('REDIS_PASSWORD') || undefined,
        },
      }),
    }),
    BullModule.registerQueue({ name: 'backfill-single' }),
  ],
  controllers: [AdminController, StandingsController],
  providers: [AdminCompetitionsService, AdminUsersService, AdminScoringService, AdminBadgesService, FootballDataService],
})
export class AdminModule {}
