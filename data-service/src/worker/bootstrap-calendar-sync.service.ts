import { Injectable, Logger } from '@nestjs/common';
import { DsCompetition, SportType } from '@prisma/client-ds';
import { AllSportsApiService } from '../allsportsapi/allsportsapi.service';
import { FixtureUpsertService } from './fixture-upsert.service';
import { FixtureRepository } from './repositories/fixture.repository';
import { SyncLogRepository } from './repositories/sync-log.repository';

const SPORTS: SportType[] = ['FOOTBALL', 'BASKETBALL', 'TENNIS'];

@Injectable()
export class BootstrapCalendarSyncService {
  private readonly logger = new Logger(BootstrapCalendarSyncService.name);

  constructor(
    private readonly allSports: AllSportsApiService,
    private readonly upsert: FixtureUpsertService,
    private readonly repo: FixtureRepository,
    private readonly syncLog: SyncLogRepository,
  ) {}

  async run(): Promise<void> {
    for (const sport of SPORTS) {
      await this.syncSport(sport);
    }
  }

  private async syncSport(sport: SportType): Promise<void> {
    const dbSport = await this.repo.findSportBySlug(sport);
    if (!dbSport) return;

    const competitions = await this.repo.findActiveCompetitionsForSport(dbSport.id);
    this.logger.log(`bootstrap-calendar(${sport}): ${competitions.length} active competitions`);

    for (const comp of competitions) {
      await this.syncCompetition(sport, comp);
      await this.delay();
    }
  }

  protected delay(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 1_000));
  }

  private async syncCompetition(sport: SportType, comp: DsCompetition): Promise<void> {
    if (!comp.season_start || !comp.season_end) {
      this.logger.warn(
        `bootstrap-calendar(${sport}): skip "${comp.name}" (${comp.external_id}) — missing season dates`,
      );
      return;
    }

    const from = comp.season_start.toISOString().slice(0, 10);
    const to   = comp.season_end.toISOString().slice(0, 10);

    let created = 0;
    let updated = 0;
    let skipped = 0;
    let errors  = 0;

    try {
      const rawFixtures = await this.allSports.getFixturesByLeague(sport, comp.external_id, from, to);

      for (const raw of rawFixtures) {
        try {
          const result = await this.upsert.upsertFixture(sport, raw, { skipLive: false });
          if (result === 'created')      created++;
          else if (result === 'updated') updated++;
          else                           skipped++;
        } catch (err: any) {
          errors++;
          this.logger.warn(
            `bootstrap-calendar(${sport}/${comp.name}): fixture ${raw.event_key} error — ${err.message}`,
          );
        }
      }
    } catch (err: any) {
      errors++;
      this.logger.error(
        `bootstrap-calendar(${sport}): AllSports error for "${comp.name}" — ${err.message}`,
        err.stack,
      );
    }

    this.logger.log(
      `bootstrap-calendar(${sport}/${comp.name}): +${created} created, ~${updated} updated, =${skipped} skipped, !${errors} errors`,
    );

    await this.syncLog.createLog({
      type:           'BOOTSTRAP_CALENDAR',
      sport,
      competition_id: comp.id,
      from_date:      comp.season_start,
      to_date:        comp.season_end,
      competitions:   1,
      fixtures:       created + updated,
      details:        { created, updated, skipped, errors },
    });
  }
}
