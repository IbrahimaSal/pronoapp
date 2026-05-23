import { Inject, Injectable } from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS_CLIENT } from '../../core/redis/redis.provider';

const PRESENCE_KEY = 'worker:presence:active';
const PRESENCE_TTL_S = 120;

@Injectable()
export class PresenceService {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async wake(): Promise<void> {
    await this.redis.set(PRESENCE_KEY, '1', 'EX', PRESENCE_TTL_S);
  }

  async sleep(): Promise<void> {
    await this.redis.del(PRESENCE_KEY);
  }
}
