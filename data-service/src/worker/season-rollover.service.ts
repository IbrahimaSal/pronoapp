import { Injectable, Logger } from '@nestjs/common';
import { DsCompetition } from '@prisma/client-ds';
import { FootballDataClient } from '../footballdata/football-data.client';
import { BackfillService } from '../admin/backfill.service';
import { FixtureRepository } from './repositories/fixture.repository';
import { newSeasonYear } from './season-rollover';

export interface RolledOverSeason {
  externalId: string;
  seasonYear: number;
}

/**
 * US-078 — Creates the provider's new season of each tracked competition, then loads its calendar.
 * Name, country, logo and tracking flags come from the previous season; dates from the provider.
 */
@Injectable()
export class SeasonRolloverService {
  private readonly logger = new Logger(SeasonRolloverService.name);

  constructor(
    private readonly fd: FootballDataClient,
    private readonly repo: FixtureRepository,
    private readonly backfill: BackfillService,
  ) {}

  async run({ dryRun = false }: { dryRun?: boolean } = {}): Promise<RolledOverSeason[]> {
    const sport = await this.repo.findSportBySlug('FOOTBALL');
    if (!sport) return [];

    const rolledOver: RolledOverSeason[] = [];
    for (const latest of this.latestSeasons(await this.repo.findActiveCompetitionsForSport(sport.id))) {
      try {
        const { currentSeason } = await this.fd.getCompetition(latest.external_id);
        const seasonYear = newSeasonYear(latest.season_year, currentSeason.startDate);
        if (seasonYear === null) continue;

        rolledOver.push({ externalId: latest.external_id, seasonYear });
        this.logger.log(`${dryRun ? '[dry-run] ' : ''}new season ${latest.external_id} ${seasonYear} (was ${latest.season_year})`);
        if (dryRun) continue;

        await this.repo.createCompetitionSeason(latest, {
          seasonYear,
          seasonStart: new Date(`${currentSeason.startDate}T00:00:00Z`),
          seasonEnd: new Date(`${currentSeason.endDate}T23:59:59Z`),
        });
        await this.backfill.backfillSingle('FOOTBALL', latest.external_id, seasonYear);
      } catch (err: any) {
        this.logger.warn(`season rollover failed for ${latest.external_id} — ${err.message}`);
      }
    }
    return rolledOver;
  }

  private latestSeasons(competitions: DsCompetition[]): DsCompetition[] {
    const byCode = new Map<string, DsCompetition>();
    for (const c of competitions) {
      if ((byCode.get(c.external_id)?.season_year ?? -Infinity) < c.season_year) byCode.set(c.external_id, c);
    }
    return [...byCode.values()];
  }
}
