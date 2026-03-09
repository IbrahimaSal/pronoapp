import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS_CLIENT } from './redis.provider';
import { STREAM_NAME } from '../../domain/events/stream-events';

const CONSUMER_GROUP = 'data-service';
const CONSUMER_NAME = `consumer-${process.pid}`;

@Injectable()
export class StreamService implements OnModuleInit {
  private readonly logger = new Logger(StreamService.name);

  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async onModuleInit() {
    await this.ensureGroup();
  }

  async publish(eventType: string, payload: Record<string, unknown>): Promise<void> {
    await this.redis.xadd(
      STREAM_NAME,
      '*',
      'type', eventType,
      'payload', JSON.stringify(payload),
      'ts', Date.now().toString(),
    );
  }

  async consume(
    handler: (type: string, payload: unknown) => Promise<void>,
    count = 10,
  ): Promise<void> {
    const results = await this.redis.xreadgroup(
      'GROUP', CONSUMER_GROUP, CONSUMER_NAME,
      'COUNT', count,
      'BLOCK', 2000,
      'STREAMS', STREAM_NAME, '>',
    ) as Array<[string, Array<[string, string[]]>]> | null;

    if (!results) return;

    for (const [, messages] of results) {
      for (const [id, fields] of messages) {
        const data = this.parseFields(fields);
        try {
          await handler(data.type, JSON.parse(data.payload));
          await this.redis.xack(STREAM_NAME, CONSUMER_GROUP, id);
        } catch (err) {
          this.logger.error(`Handler failed for message ${id}: ${err}`);
        }
      }
    }
  }

  private async ensureGroup(): Promise<void> {
    try {
      await this.redis.xgroup('CREATE', STREAM_NAME, CONSUMER_GROUP, '$', 'MKSTREAM');
      this.logger.log(`Consumer group '${CONSUMER_GROUP}' created`);
    } catch (err: unknown) {
      if (err instanceof Error && err.message.includes('BUSYGROUP')) {
        this.logger.debug(`Consumer group '${CONSUMER_GROUP}' already exists`);
      } else {
        throw err;
      }
    }
  }

  private parseFields(fields: string[]): Record<string, string> {
    const result: Record<string, string> = {};
    for (let i = 0; i < fields.length; i += 2) {
      result[fields[i]] = fields[i + 1];
    }
    return result;
  }
}
