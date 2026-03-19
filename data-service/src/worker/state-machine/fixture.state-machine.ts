import { Inject, Injectable, Logger } from '@nestjs/common';
import { FixtureStatus } from '@prisma/client-ds';
import { Redis } from 'ioredis';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { REDIS_CLIENT } from '../../shared/redis/redis.provider';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

type Transition = [FixtureStatus, FixtureStatus];

const ALLOWED_TRANSITIONS: Transition[] = [
  ['SCHEDULED', 'LIVE'],
  ['SCHEDULED', 'FINISHED'],
  ['LIVE', 'FINISHED'],
  ['LIVE', 'SUSPENDED'],
  ['SUSPENDED', 'LIVE'],
  ['SCHEDULED', 'POSTPONED'],
  ['SCHEDULED', 'CANCELLED'],
  ['LIVE', 'CANCELLED'],
];

function isAllowed(from: FixtureStatus, to: FixtureStatus): boolean {
  return ALLOWED_TRANSITIONS.some(([f, t]) => f === from && t === to);
}

// Clé bridge lue par l'API (live.controller.ts) : live:score:allsports-{sport}-{externalId}
function bridgeKey(sport: string, externalId: string): string {
  return `live:score:allsports-${sport.toLowerCase()}-${externalId}`;
}

@Injectable()
export class FixtureStateMachine {
  private readonly logger = new Logger(FixtureStateMachine.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    @InjectQueue('fixture-enrichment') private readonly enrichmentQueue: Queue,
  ) {}

  async transition(
    fixtureId: string,
    newStatus: FixtureStatus,
    liveHash?: Record<string, string>,
  ): Promise<void> {
    const fixture = await this.prisma.dsFixture.findUnique({
      where: { id: fixtureId },
      include: { sport: true },
    });
    if (!fixture) {
      this.logger.warn(`transition: fixture ${fixtureId} not found`);
      return;
    }

    const currentStatus = fixture.status as FixtureStatus;
    if (currentStatus === newStatus) return;

    if (!isAllowed(currentStatus, newStatus)) {
      this.logger.debug(`transition: ${currentStatus} → ${newStatus} not allowed for ${fixtureId}`);
      return;
    }

    // Update PostgreSQL
    await this.prisma.dsFixture.update({
      where: { id: fixtureId },
      data: {
        status: newStatus,
        ...(liveHash?.homeScore !== undefined
          ? { home_score: parseInt(liveHash.homeScore, 10) || 0 }
          : {}),
        ...(liveHash?.awayScore !== undefined
          ? { away_score: parseInt(liveHash.awayScore, 10) || 0 }
          : {}),
        ...(liveHash?.minute ? { minute: parseInt(liveHash.minute, 10) || null } : {}),
        ...(liveHash?.period ? { period: liveHash.period } : {}),
      },
    });

    const key = `fixture:${fixtureId}:live`;
    const bridge = bridgeKey(fixture.sport.slug, fixture.external_id);

    if (newStatus === 'LIVE') {
      const hash = liveHash ?? {
        status: 'LIVE',
        homeScore: String(fixture.home_score ?? 0),
        awayScore: String(fixture.away_score ?? 0),
        minute: '',
        period: '',
        updatedAt: new Date().toISOString(),
      };
      await this.redis.hset(key, hash);
      await this.redis.hset(bridge, hash);
      await this.redis.incr('worker:live-count');
      await this.redis.publish(`fixture:${fixtureId}:events`, JSON.stringify({ event: 'MATCH_STARTED', fixtureId }));
      this.logger.log(`[SM] ${fixtureId}: SCHEDULED → LIVE`);
    }

    if (newStatus === 'FINISHED') {
      if (liveHash) await this.redis.hset(key, liveHash);
      await this.redis.del(key);
      await this.redis.del(bridge);
      if (currentStatus === 'LIVE') await this.redis.decr('worker:live-count');
      await this.redis.publish(`fixture:${fixtureId}:events`, JSON.stringify({ event: 'MATCH_FINISHED', fixtureId }));

      await this.enrichmentQueue.add('enrich', { fixtureId, sport: fixture.sport.slug }, {
        attempts: 4,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: true,
      });
      this.logger.log(`[SM] ${fixtureId}: LIVE → FINISHED`);
    }

    if (newStatus === 'SUSPENDED') {
      await this.redis.hset(key, { ...(liveHash ?? {}), status: 'SUSPENDED' });
      await this.redis.hset(bridge, { ...(liveHash ?? {}), status: 'SUSPENDED' });
      await this.redis.publish(`fixture:${fixtureId}:events`, JSON.stringify({ event: 'MATCH_SUSPENDED', fixtureId }));
      this.logger.log(`[SM] ${fixtureId}: LIVE → SUSPENDED`);
    }
  }

  async updateLiveHash(fixtureId: string, hash: Record<string, string>): Promise<void> {
    const fixture = await this.prisma.dsFixture.findUnique({
      where: { id: fixtureId },
      include: { sport: true },
    });
    if (!fixture) return;

    const full = { ...hash, updatedAt: new Date().toISOString() };
    const key = `fixture:${fixtureId}:live`;
    const bridge = bridgeKey(fixture.sport.slug, fixture.external_id);

    await this.redis.hset(key, full);
    await this.redis.hset(bridge, full);
    await this.redis.publish(`fixture:${fixtureId}:events`, JSON.stringify({ event: 'SCORE_UPDATE', fixtureId, data: hash }));
  }
}
