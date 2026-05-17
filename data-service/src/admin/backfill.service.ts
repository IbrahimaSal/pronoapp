import { Injectable, Logger } from '@nestjs/common';
import { SportType } from '@prisma/client-ds';
import { PrismaService } from '../shared/prisma/prisma.service';
import { AllSportsApiService } from '../allsportsapi/allsportsapi.service';
import { FixtureUpsertService } from '../worker/fixture-upsert.service';

@Injectable()
export class BackfillService {
  private readonly logger = new Logger(BackfillService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly allSports: AllSportsApiService,
    private readonly upsert: FixtureUpsertService,
  ) {}

  /**
   * Backfill all tracked competitions for a sport (or all sports).
   * Football & Basketball: fetches full current season via leagueId.
   * Tennis: skipped (tournaments are short-lived, date-range sync is sufficient).
   */
  private seasonRange(sport: SportType): { from: string; to: string } {
    const now = new Date();
    const year = now.getFullYear();
    // Football/Euroleague: season Aug–Jun ; NBA: Oct–Jul
    if (sport === 'BASKETBALL') {
      return { from: `${year - 1}-10-01`, to: `${year}-07-31` };
    }
    // Football: season starts August
    const seasonStart = now.getMonth() >= 7 ? year : year - 1;
    return { from: `${seasonStart}-08-01`, to: `${seasonStart + 1}-07-31` };
  }

  async backfillSingle(sport: SportType, externalId: string): Promise<{ competition: string; fetched: number }> {
    const { from, to } = this.seasonRange(sport);
    const comp = await this.prisma.dsCompetition.findFirst({
      where: { external_id: externalId, sport: { slug: sport } },
    });
    if (!comp) throw new Error(`Competition not found: ${sport}/${externalId}`);

    this.logger.log(`Backfilling single: ${sport} ${comp.name} (leagueId=${externalId}, ${from}→${to})`);
    const fixtures = await this.allSports.getFixturesByLeague(sport, externalId, from, to);
    let upserted = 0;
    for (const raw of fixtures) {
      try {
        await this.upsert.upsertFixture(sport, raw, { skipLive: false });
        upserted++;
      } catch (err) {
        this.logger.warn(`Backfill upsert error ${raw.event_key}: ${err.message}`);
      }
    }
    this.logger.log(`Backfilled ${upserted}/${fixtures.length} fixtures for ${comp.name}`);
    return { competition: comp.name, fetched: upserted };
  }

  async backfill(sport?: SportType): Promise<{ competition: string; fetched: number; sport: string }[]> {
    const sports: SportType[] = sport ? [sport] : ['FOOTBALL', 'BASKETBALL'];
    const results: { competition: string; fetched: number; sport: string }[] = [];

    for (const s of sports) {
      const { from, to } = this.seasonRange(s);
      const competitions = await this.prisma.dsCompetition.findMany({
        where: { sport: { slug: s }, is_live_tracked: true },
      });

      for (const comp of competitions) {
        this.logger.log(`Backfilling ${s} ${comp.name} (leagueId=${comp.external_id}, ${from}→${to})`);
        const fixtures = await this.allSports.getFixturesByLeague(s, comp.external_id, from, to);

        let upserted = 0;
        for (const raw of fixtures) {
          try {
            await this.upsert.upsertFixture(s, raw, { skipLive: false });
            upserted++;
          } catch (err) {
            this.logger.warn(`Backfill upsert error ${raw.event_key}: ${err.message}`);
          }
        }

        results.push({ sport: s, competition: comp.name, fetched: upserted });
        this.logger.log(`Backfilled ${upserted}/${fixtures.length} fixtures for ${comp.name}`);
      }
    }

    return results;
  }
}
