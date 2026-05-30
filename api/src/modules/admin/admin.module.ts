import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { PrismaModule } from '../../prisma/prisma.module';
import { AdminController } from './admin.controller';
import { AdminCompetitionsService } from './admin-competitions.service';
import { AdminUsersService } from './admin-users.service';
import { AdminScoringService } from './admin-scoring.service';

@Module({
  imports: [
    PrismaModule,
    HttpModule,
    ConfigModule,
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
  controllers: [AdminController],
  providers: [AdminCompetitionsService, AdminUsersService, AdminScoringService],
})
export class AdminModule {}
