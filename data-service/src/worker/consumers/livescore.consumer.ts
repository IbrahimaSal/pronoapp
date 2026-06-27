import { Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { FootballDataClient } from '../../footballdata/football-data.client';
import { FixtureRepository } from '../repositories/fixture.repository';
import { FixtureUpsertService } from '../fixture-upsert.service';
import { PrismaService } from '../../shared/prisma/prisma.service';

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

function toUtcDateStr(d: Date): string {
  return d.toISOString().slice(0, 10);
}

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
    const today = toUtcDateStr(now);

    // LIVE fixtures: always poll regardless of scheduled_at — no time window
    // Include scheduled_at to derive the correct UTC date for the API call
    const liveComps = await this.prisma.dsCompetition.findMany({
      where: { sport_id: sport.id, is_active: true, fixtures: { some: { status: 'LIVE' } } },
      include: { fixtures: { where: { status: 'LIVE' }, select: { scheduled_at: true } } },
    });

    // SCHEDULED fixtures: only within ±2h window to anticipate kick-off
    const scheduledComps = await this.prisma.dsCompetition.findMany({
      where: {
        sport_id: sport.id,
        is_active: true,
        fixtures: { some: { status: 'SCHEDULED', scheduled_at: { gte: windowStart, lte: windowEnd } } },
      },
    });

    // Merge by competition id, collecting the UTC dates to poll per competition.
    // LIVE fixtures derive their poll date from scheduled_at (handles cross-midnight UTC matches).
    // SCHEDULED fixtures always use today UTC.
    type CompEntry = { external_id: string; dates: Set<string> };
    const compMap = new Map<string, CompEntry>();

    for (const comp of liveComps) {
      const dates = new Set(comp.fixtures.map((f) => toUtcDateStr(f.scheduled_at)));
      compMap.set(comp.id, { external_id: comp.external_id, dates });
    }

    for (const comp of scheduledComps) {
      if (compMap.has(comp.id)) {
        compMap.get(comp.id)!.dates.add(today);
      } else {
        compMap.set(comp.id, { external_id: comp.external_id, dates: new Set([today]) });
      }
    }

    if (compMap.size === 0) {
      this.logger.debug('livescore: no live or imminent fixtures — skipping poll');
      return;
    }

    for (const { external_id, dates } of compMap.values()) {
      try {
        const sorted = [...dates].sort();
        const dateFrom = sorted[0];
        const dateTo   = sorted[sorted.length - 1];

        const matches = await this.fd.getMatches(external_id, dateFrom, dateTo);
        for (const m of matches) {
          await this.upsert.upsertFixture('FOOTBALL', m);
        }
        this.logger.debug(`livescore: ${external_id} [${dateFrom}→${dateTo}] — ${matches.length} matches polled`);
      } catch (err: any) {
        this.logger.error(`livescore: failed for ${external_id} — ${err.message}`);
      }
    }
  }
}
