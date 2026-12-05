import { Injectable, Logger } from '@nestjs/common';
import { FootballDataClient } from '../footballdata/football-data.client';
import { FixtureRepository } from './repositories/fixture.repository';
import { SyncLogRepository } from './repositories/sync-log.repository';
import { FixtureUpsertService } from './fixture-upsert.service';
function toDateString(d: Date): string {
  return d.toISOString().slice(0, 10);
}

const DELAY_MS = 6_000;
const CATCHUP_WINDOW_DAYS = 30;
const OPEN_FIXTURE_MARGIN_DAYS = 7;

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

@Injectable()
export class CatchUpService {
  private readonly logger = new Logger(CatchUpService.name);

  constructor(
    private readonly fd: FootballDataClient,
    private readonly repo: FixtureRepository,
    private readonly syncLog: SyncLogRepository,
    private readonly upsert: FixtureUpsertService,
  ) {}

  async run(): Promise<void> {
    const sport = await this.repo.findSportBySlug('FOOTBALL');
    if (!sport) {
      this.logger.warn('catch-up: FOOTBALL sport not in DB');
      return;
    }

    const competitions = await this.repo.findActiveCompetitionsForSport(sport.id);
    if (competitions.length === 0) {
      this.logger.log('catch-up: no active competitions');
      return;
    }

    const today = new Date();
    let first = true;

    for (const comp of competitions) {
      if (!first) await delay(DELAY_MS);
      first = false;

      try {
        const lastLog = await this.syncLog.getLastUpdateLogForCompetition(comp.id);
        const watermark = lastLog?.to_date
          ? new Date(lastLog.to_date)
          : new Date(Date.now() - CATCHUP_WINDOW_DAYS * 86_400_000);
        // Fixtures left open before the watermark (service down) would otherwise never be closed.
        // Their stored kick-off may be a placeholder later than the real one, hence the margin.
        const oldestOpen = await this.repo.findOldestOpenFixtureDate(comp.id, watermark);
        const from = oldestOpen
          ? new Date(oldestOpen.getTime() - OPEN_FIXTURE_MARGIN_DAYS * 86_400_000)
          : watermark;

        const fromStr = toDateString(from);
        const toStr   = toDateString(today);

        this.logger.log(`catch-up: ${comp.external_id}/${comp.season_year} [${fromStr} → ${toStr}]`);

        const matches = await this.fd.getMatches(comp.external_id, fromStr, toStr);
        let upserted = 0;

        for (const m of matches) {
          const result = await this.upsert.upsertFixture('FOOTBALL', m);
          if (result !== 'skipped') upserted++;
        }

        await this.syncLog.createLog({
          type:           'UPDATE_SEED',
          sport:          'FOOTBALL',
          competition_id: comp.id,
          from_date:      from,
          to_date:        today,
          competitions:   1,
          fixtures:       upserted,
        });

        this.logger.log(`catch-up: ${comp.external_id} — ${upserted} fixtures upserted`);
      } catch (err: any) {
        this.logger.error(`catch-up: failed for ${comp.external_id} — ${err.message}`);
      }
    }
  }
}
