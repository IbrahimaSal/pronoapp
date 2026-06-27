import { forwardRef, Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { PrismaService } from '../../../prisma/prisma.service';
import { EventsService } from './events.service';
import { LiveGateway } from '../../live/live.gateway';

@Injectable()
export class MatchFinishedListener implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MatchFinishedListener.name);
  private subscriber: Redis;
  private readonly inFlight = new Set<string>();
  private readonly inFlightLive = new Set<string>();

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly eventsService: EventsService,
    @Inject(forwardRef(() => LiveGateway)) private readonly liveGateway: LiveGateway,
  ) {}

  onModuleInit() {
    this.subscriber = new Redis({
      host: this.config.get<string>('REDIS_HOST', 'localhost'),
      port: this.config.get<number>('REDIS_PORT', 6379),
    });

    // fixture:<id>:events channel — published by data-service state machine
    this.subscriber.psubscribe('fixture:*:events', (err) => {
      if (err) this.logger.error('Redis psubscribe error', err);
      else this.logger.log('Listening for fixture events (MATCH_FINISHED, SCORE_UPDATE)');
    });

    this.subscriber.on('pmessage', (_pattern, _channel, message) => {
      try {
        const payload = JSON.parse(message) as { event: string; fixtureId: string; data?: Record<string, string> };
        if (payload.event === 'MATCH_FINISHED') {
          this.handleMatchFinished(payload.fixtureId).catch(() => {});
        } else if (payload.event === 'SCORE_UPDATE') {
          this.handleScoreUpdate(payload.fixtureId).catch(() => {});
          if (payload.data) {
            const d = payload.data;
            this.liveGateway.emitScoreUpdate(payload.fixtureId, {
              homeScore: d.homeScore ?? '0',
              awayScore: d.awayScore ?? '0',
              minute: d.minute || null,
              period: d.period || null,
              updatedAt: d.updatedAt ?? new Date().toISOString(),
            });
          }
        }
      } catch {
        // malformed message — ignore
      }
    });

    // Catch-up : score any FINISHED fixtures whose predictions are still PENDING
    // Handles the case where the API was down when MATCH_FINISHED was published
    this.runCatchUp().then(() => this.eventsService.recalculateAllRanks().catch(() => {}));
  }

  onModuleDestroy() {
    this.subscriber.disconnect();
  }

  private async runCatchUp(): Promise<void> {
    try {
      const unscoredFixtures = await this.prisma.dsFixture.findMany({
        where: {
          status: 'FINISHED',
          predictions: { some: { scoring_status: 'PENDING' } },
        },
        select: { id: true },
      });

      if (unscoredFixtures.length === 0) return;

      this.logger.log(`Catch-up: ${unscoredFixtures.length} fixture(s) with pending predictions`);
      for (const { id } of unscoredFixtures) {
        await this.handleMatchFinished(id);
      }
    } catch (err: any) {
      this.logger.error(`Catch-up failed: ${err.message}`);
    }
  }

  private async handleScoreUpdate(fixtureId: string): Promise<void> {
    if (this.inFlightLive.has(fixtureId)) return;
    this.inFlightLive.add(fixtureId);
    try {
      const result = await this.eventsService.triggerLiveScoring(fixtureId);
      this.logger.debug(`Live points updated for ${result.predictionsUpdated} predictions on fixture ${fixtureId}`);
    } catch (err: any) {
      this.logger.warn(`Live scoring skipped for ${fixtureId}: ${err.message}`);
    } finally {
      this.inFlightLive.delete(fixtureId);
    }
  }

  private async handleMatchFinished(fixtureId: string): Promise<void> {
    if (this.inFlight.has(fixtureId)) return;
    this.inFlight.add(fixtureId);
    try {
      const result = await this.eventsService.triggerScoring(fixtureId);
      this.logger.log(`Scored ${result.predictionsScored} predictions for fixture ${fixtureId}`);
    } catch (err: any) {
      // NotFoundException = fixture not found or not FINISHED yet — transient, safe to ignore
      this.logger.warn(`Scoring skipped for ${fixtureId}: ${err.message}`);
    } finally {
      this.inFlight.delete(fixtureId);
    }
  }
}
