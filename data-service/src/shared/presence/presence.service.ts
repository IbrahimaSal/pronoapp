import { Inject, Injectable } from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS_CLIENT } from '../redis/redis.provider';

const PRESENCE_KEY = 'worker:presence:active';
const CACHE_TTL_MS = 30_000;

@Injectable()
export class PresenceService {
  private cachedActive = false;
  private cacheExpiresAt = 0;

  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async isActive(): Promise<boolean> {
    if (Date.now() < this.cacheExpiresAt) return this.cachedActive;
    try {
      this.cachedActive = (await this.redis.get(PRESENCE_KEY)) !== null;
    } catch {
      this.cachedActive = true; // fail-open on Redis error
    }
    this.cacheExpiresAt = Date.now() + CACHE_TTL_MS;
    return this.cachedActive;
  }
}
