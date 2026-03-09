import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { RedisModule } from '../../core/redis/redis.module';
import { EventsModule } from '../events/events.module';
import { ScoringModule } from '../scoring/scoring.module';
import { LiveStreamService } from './live-stream.service';
import { LiveGateway } from './live.gateway';
import { LiveController } from './live.controller';

@Module({
  imports: [ConfigModule, RedisModule, EventsModule, ScoringModule],
  controllers: [LiveController],
  providers: [LiveStreamService, LiveGateway],
})
export class LiveModule {}
