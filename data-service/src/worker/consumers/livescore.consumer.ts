import { Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { FootballDataClient } from '../../footballdata/football-data.client';
import { FixtureRepository } from '../repositories/fixture.repository';
import { FixtureUpsertService } from '../fixture-upsert.service';
import { PrismaService } from '../../shared/prisma/prisma.service';

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

@Processor('livescore')
export class LivescoreConsumer extends WorkerHost {
  private readonly logger = new Logger(LivescoreConsumer.name);

  constructor(
    private readonly fd: FootballDataClient,
    private readonly repo: FixtureRepository,
    private readonly upsert: FixtureUpsertService,
    private readonly prisma: PrismaService,
  ) {
    super();
  }

  async process(_job: Job): Promise<void> {
    const sport = await this.repo.findSportBySlug('FOOTBALL');
    if (!sport) return;

    const now = new Date();
    const windowStart = new Date(now.getTime() - TWO_HOURS_MS);
    const windowEnd   = new Date(now.getTime() + TWO_HOURS_MS);

    // Find competitions with at least one LIVE or imminent SCHEDULED fixture
    const activeCompetitions = await this.prisma.dsCompetition.findMany({
      where: {
        sport_id: sport.id,
        is_active: true,
        fixtures: {
          some: {
            status: { in: ['LIVE', 'SCHEDULED'] },
            scheduled_at: { gte: windowStart, lte: windowEnd },
          },
        },
      },
    });

    if (activeCompetitions.length === 0) {
      this.logger.debug('livescore: no live or imminent fixtures — skipping poll');
      return;
    }

    const today = now.toISOString().slice(0, 10);

    for (const comp of activeCompetitions) {
      try {
        // No status filter: catches IN_PLAY, PAUSED (halftime), EXTRA_TIME, PENALTY_SHOOTOUT
        const matches = await this.fd.getMatches(comp.external_id, today, today);
        for (const m of matches) {
          await this.upsert.upsertFixture('FOOTBALL', m);
        }
        this.logger.debug(`livescore: ${comp.external_id} — ${matches.length} live matches polled`);
      } catch (err: any) {
        this.logger.error(`livescore: failed for ${comp.external_id} — ${err.message}`);
      }
    }
  }
}
