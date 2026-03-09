import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS_CLIENT } from '../../core/redis/redis.provider';
import { EVENT_REPOSITORY, EventRepositoryContract } from '../events/domain/contracts/event.repository.contract';
import { ScoringService } from '../scoring/application/scoring.service';
import { LiveGateway } from './live.gateway';

@Injectable()
export class LiveStreamService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(LiveStreamService.name);
  private readonly streamKey = 'match.events';
  private readonly groupName = 'api-consumer';
  private readonly consumerName = 'api-1';
  private running = false;
  private consumer: Redis;

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    @Inject(EVENT_REPOSITORY) private readonly eventRepo: EventRepositoryContract,
    private readonly scoringService: ScoringService,
    private readonly gateway: LiveGateway,
  ) {
    this.consumer = redis.duplicate();
  }

  async onModuleInit() {
    await this.ensureGroup();
    this.running = true;
    this.consume();
    this.logger.log(`LiveStreamService consuming stream "${this.streamKey}"...`);
  }

  onModuleDestroy() {
    this.running = false;
    this.consumer.disconnect();
  }

  private async ensureGroup() {
    try {
      await this.consumer.xgroup('CREATE', this.streamKey, this.groupName, '$', 'MKSTREAM');
    } catch (err: any) {
      if (!err.message?.includes('BUSYGROUP')) {
        this.logger.warn(`xgroup create: ${err.message}`);
      }
    }
  }

  private async consume() {
    while (this.running) {
      try {
        const results = await this.consumer.xreadgroup(
          'GROUP', this.groupName, this.consumerName,
          'COUNT', '10',
          'BLOCK', '2000',
          'STREAMS', this.streamKey, '>',
        ) as Array<[string, Array<[string, string[]]>]> | null;

        if (!results) continue;

        for (const [, messages] of results) {
          for (const [id, fields] of messages) {
            await this.processMessage(fields);
            await this.consumer.xack(this.streamKey, this.groupName, id);
          }
        }
      } catch (err: any) {
        if (this.running) {
          this.logger.error(`Stream error: ${err.message}`);
          await new Promise((r) => setTimeout(r, 1000));
        }
      }
    }
  }

  private async processMessage(fields: string[]) {
    const data: Record<string, string> = {};
    for (let i = 0; i < fields.length; i += 2) {
      data[fields[i]] = fields[i + 1];
    }

    const type = data['type'];
    const externalId = data['externalId'];
    if (!type || !externalId) return;

    try {
      if (type === 'match.kicked_off') {
        await this.handleKickedOff(externalId);
      } else if (type === 'score.updated') {
        await this.handleScoreUpdated(externalId, data);
      } else if (type === 'match.finished') {
        await this.handleFinished(externalId);
      }
    } catch (err: any) {
      this.logger.error(`processMessage error [${type}] ${externalId}: ${err.message}`);
    }
  }

  private async handleKickedOff(externalId: string) {
    const withRel = await this.eventRepo.findByExternalId(externalId);
    if (!withRel) return;
    await this.eventRepo.updateStatus(withRel.event.id, 'LIVE');
    await this.redis.set(`live:api:ext:${externalId}`, withRel.event.id);
    this.logger.log(`Event ${withRel.event.id} → LIVE (externalId=${externalId})`);
  }

  private async handleScoreUpdated(externalId: string, data: Record<string, string>) {
    const internalId = await this.redis.get(`live:api:ext:${externalId}`);
    if (!internalId) return;

    const score = {
      homeScore: data['homeScore'] ?? '0',
      awayScore: data['awayScore'] ?? '0',
      minute: data['minute'] ?? null,
      period: data['period'] ?? null,
      updatedAt: new Date().toISOString(),
    };

    this.gateway.emitScoreUpdate(internalId, score);
  }

  private async handleFinished(externalId: string) {
    const internalId = await this.redis.get(`live:api:ext:${externalId}`);
    if (!internalId) {
      const withRel = await this.eventRepo.findByExternalId(externalId);
      if (!withRel) return;
      await this.eventRepo.updateStatus(withRel.event.id, 'FINISHED');
      await this.scoringService.calculatePointsForEvent(withRel.event.id);
      return;
    }
    await this.eventRepo.updateStatus(internalId, 'FINISHED');
    await this.scoringService.calculatePointsForEvent(internalId);
    await this.redis.del(`live:api:ext:${externalId}`);
    this.logger.log(`Event ${internalId} → FINISHED`);
  }
}
