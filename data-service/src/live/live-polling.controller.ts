import { Controller, Get, Inject, NotFoundException, Param } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Redis } from 'ioredis';
import { REDIS_CLIENT } from '../shared/redis/redis.provider';

@Controller('fixtures')
export class LivePollingController {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  // Strategy 1: REST polling — 10 req/min per IP per fixture
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Get(':id/live')
  async getLive(@Param('id') id: string) {
    const hash = await this.redis.hgetall(`fixture:${id}:live`);
    if (!hash || Object.keys(hash).length === 0) {
      throw new NotFoundException(`No live data for fixture ${id}`);
    }
    return hash;
  }
}
