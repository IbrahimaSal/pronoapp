import { Injectable, Logger } from '@nestjs/common';
import { FdMatch } from '../footballdata/football-data.types';
import { FixtureRepository } from '../worker/repositories/fixture.repository';
import { OddsApiClient, OddsEventWithH2H } from './odds-api.client';
import { FD_CODE_TO_ODDS_SPORT } from './odds-sport-keys';
import { matchOddsEvent } from './team-name-normalizer';

export interface EnrichmentResult {
  matched:   number;
  unmatched: number;
  skipped:   boolean;
}

@Injectable()
export class OddsEnrichmentService {
  private readonly logger = new Logger(OddsEnrichmentService.name);

  constructor(
    private readonly oddsClient: OddsApiClient,
    private readonly repo: FixtureRepository,
  ) {}

  async enrichCompetition(
    fdCode: string,
    fdMatches: FdMatch[],
    sportId: string,
  ): Promise<EnrichmentResult> {
    const sportKey = FD_CODE_TO_ODDS_SPORT[fdCode];
    if (!sportKey) {
      this.logger.debug(`enrichCompetition: no Odds API key for ${fdCode} — skipping`);
      return { matched: 0, unmatched: fdMatches.length, skipped: true };
    }

    const oddsEvents: OddsEventWithH2H[] = await this.oddsClient.getEvents(sportKey);
    if (oddsEvents.length === 0) {
      this.logger.warn(`enrichCompetition: 0 events from Odds API for ${sportKey}`);
      return { matched: 0, unmatched: fdMatches.length, skipped: false };
    }

    let matched = 0;
    let unmatched = 0;

    for (const fdMatch of fdMatches) {
      // Only enrich SCHEDULED fixtures — FINISHED matches won't have upcoming odds
      if (fdMatch.status === 'FINISHED' || fdMatch.status === 'AWARDED') continue;

      const homeName = fdMatch.homeTeam.name;
      const awayName = fdMatch.awayTeam.name;
      if (!homeName || !awayName) continue; // TBD knock-out teams

      const event = matchOddsEvent(homeName, awayName, fdMatch.utcDate, oddsEvents);

      if (!event || !event.h2h) {
        unmatched++;
        this.logger.debug(
          `enrichCompetition: no odds match for ${homeName} vs ${awayName} (${fdMatch.utcDate})`,
        );
        continue;
      }

      try {
        await this.repo.updateFixtureOdds(sportId, String(fdMatch.id), event.h2h);
        matched++;
      } catch (err: any) {
        this.logger.error(
          `enrichCompetition: failed to store odds for fixture ${fdMatch.id} — ${err.message}`,
        );
        unmatched++;
      }
    }

    this.logger.log(
      `enrichCompetition [${fdCode}]: ${matched} matched, ${unmatched} unmatched`,
    );
    return { matched, unmatched, skipped: false };
  }
}
