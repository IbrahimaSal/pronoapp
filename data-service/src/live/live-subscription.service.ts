import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Redis } from 'ioredis';
import { REDIS_SUBSCRIBER } from '../shared/redis/redis.provider';

type EventCallback = (message: string) => void;

@Injectable()
export class LiveSubscriptionService implements OnModuleDestroy {
  private readonly logger = new Logger(LiveSubscriptionService.name);
  private readonly subscriptions = new Map<string, Set<EventCallback>>();

  constructor(@Inject(REDIS_SUBSCRIBER) private readonly sub: Redis) {
    this.sub.on('message', (channel: string, message: string) => {
      const callbacks = this.subscriptions.get(channel);
      if (callbacks) {
        for (const cb of callbacks) {
          try { cb(message); } catch { /* ignore */ }
        }
      }
    });
  }

  async subscribe(fixtureId: string, callback: EventCallback): Promise<void> {
    const channel = `fixture:${fixtureId}:events`;
    if (!this.subscriptions.has(channel)) {
      this.subscriptions.set(channel, new Set());
      await this.sub.subscribe(channel);
      this.logger.debug(`Subscribed to ${channel}`);
    }
    this.subscriptions.get(channel)!.add(callback);
  }

  async unsubscribe(fixtureId: string, callback: EventCallback): Promise<void> {
    const channel = `fixture:${fixtureId}:events`;
    const callbacks = this.subscriptions.get(channel);
    if (!callbacks) return;

    callbacks.delete(callback);
    if (callbacks.size === 0) {
      this.subscriptions.delete(channel);
      await this.sub.unsubscribe(channel);
      this.logger.debug(`Unsubscribed from ${channel}`);
    }
  }

  async onModuleDestroy() {
    await this.sub.unsubscribe();
  }
}
