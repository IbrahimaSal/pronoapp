import { Inject, Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Redis } from 'ioredis';
import { SportType } from '@prisma/client-ds';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { REDIS_CLIENT } from '../../shared/redis/redis.provider';
import { AllSportsApiService } from '../../allsportsapi/allsportsapi.service';
import { AdapterRegistry } from '../adapters/adapter.registry';

@Processor('fixture-enrichment')
export class FixtureEnrichmentConsumer extends WorkerHost {
  private readonly logger = new Logger(FixtureEnrichmentConsumer.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly allSports: AllSportsApiService,
    private readonly adapters: AdapterRegistry,
  ) {
    super();
  }

  async process(job: Job<{ fixtureId: string; sport: string }>): Promise<void> {
    const { fixtureId, sport } = job.data;

    const fixture = await this.prisma.dsFixture.findUnique({ where: { id: fixtureId } });
    if (!fixture) {
      this.logger.warn(`enrichment: fixture ${fixtureId} not found`);
      return;
    }

    const sportSlug = sport as SportType;
    const adapter = this.adapters.get(sportSlug);
    const raw = await this.allSports.getFixtureById(sportSlug as any, fixture.external_id);

    if (!raw) {
      this.logger.warn(`enrichment: no data from API for fixture ${fixtureId}`);
      return;
    }

    // Persist scores
    const scores = adapter.toScores(raw);
    for (const score of scores) {
      await this.prisma.dsFixtureScore.upsert({
        where: { fixture_id_period: { fixture_id: fixtureId, period: score.period } },
        update: { home_score: score.homeScore, away_score: score.awayScore },
        create: { fixture_id: fixtureId, period: score.period, home_score: score.homeScore, away_score: score.awayScore },
      });
    }

    // Persist events (delete old ones first for idempotency)
    const events = adapter.toEvents(raw);
    if (events.length > 0) {
      await this.prisma.dsFixtureEvent.deleteMany({ where: { fixture_id: fixtureId } });
      await this.prisma.dsFixtureEvent.createMany({
        data: events.map((e) => ({
          fixture_id: fixtureId,
          type: e.type,
          minute: e.minute,
          player: e.player,
          team_side: e.teamSide,
          detail: e.detail,
        })),
      });
    }

    // Mark enriched
    await this.prisma.dsFixture.update({
      where: { id: fixtureId },
      data: { enriched_at: new Date() },
    });

    // Invalidate REST cache
    await this.redis.del(`api:fixture:${fixtureId}`);

    this.logger.log(`Enriched fixture ${fixtureId}: ${scores.length} scores, ${events.length} events`);
  }
}
