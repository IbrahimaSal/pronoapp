import { Injectable, Logger } from '@nestjs/common';
import { FootballDataClient } from '../footballdata/football-data.client';
import { FixtureRepository } from './repositories/fixture.repository';
import { FixtureUpsertService } from './fixture-upsert.service';

const DELAY_MS = 6_000;

function toDateString(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

@Injectable()
export class BootstrapCalendarSyncService {
  private readonly logger = new Logger(BootstrapCalendarSyncService.name);

  constructor(
    private readonly fd: FootballDataClient,
    private readonly repo: FixtureRepository,
    private readonly upsert: FixtureUpsertService,
  ) {}

  async run(): Promise<void> {
    const sport = await this.repo.findSportBySlug('FOOTBALL');
    if (!sport) {
      this.logger.warn('bootstrap-calendar: FOOTBALL sport not in DB');
      return;
    }

    const competitions = await this.repo.findActiveCompetitionsForSport(sport.id);
    if (competitions.length === 0) {
      this.logger.log('bootstrap-calendar: no active competitions');
      return;
    }

    const today = new Date();
    const dateTo = toDateString(new Date(today.getTime() + 45 * 86_400_000));
    const dateFrom = toDateString(today);

    this.logger.log(`bootstrap-calendar: syncing J+45 for ${competitions.length} competition(s)`);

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
        this.logger.log(`bootstrap-calendar: ${comp.external_id} — ${upserted}/${matches.length} fixtures`);
      } catch (err: any) {
        this.logger.error(`bootstrap-calendar: failed for ${comp.external_id} — ${err.message}`);
      }
    }
  }
}
