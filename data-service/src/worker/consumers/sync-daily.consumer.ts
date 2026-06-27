import { Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { FootballDataClient } from '../../footballdata/football-data.client';
import { FixtureRepository } from '../repositories/fixture.repository';
import { FixtureUpsertService } from '../fixture-upsert.service';

const DELAY_MS = 6_000;

function toDateString(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

@Processor('sync-daily')
export class SyncDailyConsumer extends WorkerHost {
  private readonly logger = new Logger(SyncDailyConsumer.name);

  constructor(
    private readonly fd: FootballDataClient,
    private readonly repo: FixtureRepository,
    private readonly upsert: FixtureUpsertService,
  ) {
    super();
  }

  async process(job: Job<{ mode: 'full' | 'today'; sport?: string }>): Promise<void> {
    const { mode } = job.data;
    const sport = await this.repo.findSportBySlug('FOOTBALL');
    if (!sport) return;

    const competitions = await this.repo.findActiveCompetitionsForSport(sport.id);
    if (competitions.length === 0) return;

    const today = new Date();
    const dateFrom = toDateString(today);
    const dateTo   = mode === 'full'
      ? toDateString(new Date(today.getTime() + 45 * 86_400_000))
      : dateFrom;

    this.logger.log(`sync-daily [${mode}]: ${competitions.length} competition(s) [${dateFrom} → ${dateTo}]`);

    let first = true;
    for (const comp of competitions) {
      if (!first) await delay(DELAY_MS);
      first = false;

      try {
        const matches = await this.fd.getMatches(comp.external_id, dateFrom, dateTo);
        let upserted = 0;
        for (const m of matches) {
          const r = await this.upsert.upsertFixture('FOOTBALL', m);
          if (r !== 'skipped') upserted++;
        }
        this.logger.debug(`sync-daily: ${comp.external_id} — ${upserted}/${matches.length} fixtures`);
      } catch (err: any) {
        this.logger.error(`sync-daily: failed for ${comp.external_id} — ${err.message}`);
      }
    }
  }
}
