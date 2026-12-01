import { Injectable, Logger } from '@nestjs/common';
import { SportType } from '@prisma/client-ds';
import { FootballDataClient } from '../footballdata/football-data.client';
import { FixtureRepository } from '../worker/repositories/fixture.repository';
import { FixtureUpsertService } from '../worker/fixture-upsert.service';
import { OddsEnrichmentService } from '../odds/odds-enrichment.service';

function toDateString(d: Date): string {
  return d.toISOString().slice(0, 10);
}

@Injectable()
export class BackfillService {
  private readonly logger = new Logger(BackfillService.name);

  constructor(
    private readonly fd: FootballDataClient,
    private readonly repo: FixtureRepository,
    private readonly upsert: FixtureUpsertService,
    private readonly oddsEnrichment: OddsEnrichmentService,
  ) {}

  async backfillSingle(
    sport: SportType,
    externalId: string,
    seasonYear?: number,
  ): Promise<{ competition: string; fetched: number }> {
    const sportRecord = await this.repo.findSportBySlug(sport);
    if (!sportRecord) throw new Error(`Sport ${sport} not in DB`);

    // Find the competition in DB (latest season if seasonYear not specified)
    const competition = seasonYear
      ? await this.repo.findCompetitionByExternalIdAndSeason(sportRecord.id, externalId, seasonYear)
      : await this.repo.findCompetitionByExternalId(sportRecord.id, externalId);

    if (!competition) {
      this.logger.warn(`backfillSingle: ${externalId} not found in DB — skipping`);
      return { competition: externalId, fetched: 0 };
    }

    // season_start - 7 days: the provider's startDate can be later than the first matches
    const from = competition.season_start
      ? toDateString(new Date(competition.season_start.getTime() - 7 * 86_400_000))
      : toDateString(new Date(Date.now() - 30 * 86_400_000));

    // season_end + 7 days to catch delayed matches
    const to = competition.season_end
      ? toDateString(new Date(competition.season_end.getTime() + 7 * 86_400_000))
      : toDateString(new Date(Date.now() + 45 * 86_400_000));

    this.logger.log(`backfillSingle: ${externalId}/${competition.season_year} [${from} → ${to}]`);

    const matches = await this.fd.getMatches(externalId, from, to);
    let upserted = 0;

    for (const m of matches) {
      const result = await this.upsert.upsertFixture('FOOTBALL', m);
      if (result !== 'skipped') upserted++;
    }

    this.logger.log(`backfillSingle: ${externalId} — ${upserted}/${matches.length} fixtures upserted`);

    // Enrich SCHEDULED fixtures with odds from The Odds API (best-effort, never throws)
    try {
      const enrichResult = await this.oddsEnrichment.enrichCompetition(
        externalId,
        matches,
        sportRecord.id,
      );
      if (!enrichResult.skipped) {
        this.logger.log(
          `backfillSingle: odds enrichment — ${enrichResult.matched} matched, ${enrichResult.unmatched} unmatched`,
        );
      }
    } catch (err: any) {
      this.logger.warn(`backfillSingle: odds enrichment failed (non-blocking) — ${err.message}`);
    }

    return { competition: externalId, fetched: upserted };
  }

  async backfill(_sport?: SportType): Promise<{ competition: string; fetched: number; sport: string }[]> {
    const sportRecord = await this.repo.findSportBySlug('FOOTBALL');
    if (!sportRecord) return [];

    const competitions = await this.repo.findActiveCompetitionsForSport(sportRecord.id);
    const results: { competition: string; fetched: number; sport: string }[] = [];

    for (const comp of competitions) {
      const r = await this.backfillSingle('FOOTBALL', comp.external_id, comp.season_year);
      results.push({ ...r, sport: 'FOOTBALL' });
    }

    return results;
  }

  async enqueueEnrichmentForSport(_sport: string): Promise<number> {
    return 0;
  }
}
