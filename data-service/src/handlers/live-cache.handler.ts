import { Inject, Injectable, Logger } from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS_CLIENT } from '../core/redis/redis.provider';
import { UnifiedScoreEvent } from '../domain/models/unified-score-event';

@Injectable()
export class LiveCacheHandler {
  private readonly logger = new Logger(LiveCacheHandler.name);
  private readonly TTL_SECONDS = 7200; // 2h

  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async handleScoreUpdated(event: UnifiedScoreEvent): Promise<void> {
    const key = `live:score:${event.eventId}`;
    await this.redis.hset(key, {
      homeScore: event.homeScore,
      awayScore: event.awayScore,
      minute: event.minute ?? '',
      period: event.period ?? '',
      updatedAt: event.updatedAt.toISOString(),
    });
    await this.redis.expire(key, this.TTL_SECONDS);

    await this.redis.sadd('live:matches', event.eventId);
    this.logger.debug(`Score cached for event ${event.eventId}: ${event.homeScore}-${event.awayScore}`);
  }

  async getLiveScore(eventId: string): Promise<Record<string, string> | null> {
    const data = await this.redis.hgetall(`live:score:${eventId}`);
    return Object.keys(data).length > 0 ? data : null;
  }

  async removeLiveMatch(eventId: string): Promise<void> {
    await this.redis.del(`live:score:${eventId}`);
    await this.redis.srem('live:matches', eventId);
  }

  async getLiveMatchIds(): Promise<string[]> {
    return this.redis.smembers('live:matches');
  }
}
