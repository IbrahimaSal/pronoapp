import { Inject, Injectable, Logger } from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS_CLIENT } from '../core/redis/redis.provider';
import { UnifiedIncident } from '../domain/models/unified-incident';
import { TranslatorRegistry } from '../strategies/translator.registry';

@Injectable()
export class TimelineHandler {
  private readonly logger = new Logger(TimelineHandler.name);
  private readonly TTL_SECONDS = 86400; // 24h

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly translatorRegistry: TranslatorRegistry,
  ) {}

  async handleIncident(incident: UnifiedIncident): Promise<void> {
    const translator = this.translatorRegistry.getTranslator(incident.sport);
    const text = translator ? translator.toText(incident) : `${incident.type}`;

    const entry = JSON.stringify({
      type: incident.type,
      minute: incident.minute,
      player: incident.player,
      team: incident.team,
      text,
      ts: incident.occurredAt.toISOString(),
    });

    const key = `live:timeline:${incident.eventId}`;
    await this.redis.rpush(key, entry);
    await this.redis.expire(key, this.TTL_SECONDS);

    this.logger.debug(`Timeline entry added for event ${incident.eventId}: ${text}`);
  }

  async getTimeline(eventId: string): Promise<string[]> {
    return this.redis.lrange(`live:timeline:${eventId}`, 0, -1);
  }
}
