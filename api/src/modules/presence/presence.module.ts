import { Module } from '@nestjs/common';
import { RedisModule } from '../../core/redis/redis.module';
import { PresenceController } from './presence.controller';
import { PresenceService } from './presence.service';

@Module({
  imports: [RedisModule],
  controllers: [PresenceController],
  providers: [PresenceService],
})
export class PresenceModule {}
