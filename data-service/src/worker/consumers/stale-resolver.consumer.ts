import { Logger } from '@nestjs/common';
import { Processor, WorkerHost, InjectQueue } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { SportType } from '@prisma/client-ds';
import { AllSportsApiService } from '../../allsportsapi/allsportsapi.service';
import { AdapterRegistry } from '../adapters/adapter.registry';
import { FixtureUpsertService } from '../fixture-upsert.service';
import { FixtureStateMachine } from '../state-machine/fixture.state-machine';
import { FixtureRepository } from '../repositories/fixture.repository';

const SPORTS: SportType[] = ['FOOTBALL', 'BASKETBALL', 'TENNIS'];

/** Stale threshold per sport (ms). A SCHEDULED fixture past this threshold should be FINISHED. */
const STALE_THRESHOLD_MS: Record<SportType, number> = {
  FOOTBALL: 3 * 60 * 60 * 1000,    // 3h — 90min + extra time + buffer
  BASKETBALL: 3 * 60 * 60 * 1000,  // 3h — ~2h30 + OT buffer
  TENNIS: 5 * 60 * 60 * 1000,      // 5h — Grand Slam matches can run 5h+
};

/** A fixture still SCHEDULED after 24h is a zombie — force-close it. */
const ZOMBIE_THRESHOLD_MS = 24 * 60 * 60 * 1000;

@Processor('stale-resolver')
export class StaleResolverConsumer extends WorkerHost {
  private readonly logger = new Logger(StaleResolverConsumer.name);

  constructor(
    private readonly repo: FixtureRepository,
    private readonly allSports: AllSportsApiService,
    private readonly adapters: AdapterRegistry,
    private readonly upsert: FixtureUpsertService,
    private readonly stateMachine: FixtureStateMachine,
    @InjectQueue('livescore') private readonly livescoreQueue: Queue,
  ) {
    super();
  }

  async process(_job: Job): Promise<void> {
    let totalApiCalls = 0;
    let totalUpdated = 0;
    let totalZombies = 0;

    for (const sport of SPORTS) {
      const { apiCalls, updated, zombies } = await this.resolveStale(sport);
      totalApiCalls += apiCalls;
      totalUpdated += updated;
      totalZombies += zombies;
    }

    this.logger.log(
      `stale-resolver: updated=${totalUpdated}, apiCalls=${totalApiCalls}, zombies=${totalZombies}`,
    );
  }

  private async resolveStale(
    sport: SportType,
  ): Promise<{ apiCalls: number; updated: number; zombies: number }> {
    const now = Date.now();
    const cutoff = new Date(now - STALE_THRESHOLD_MS[sport]);

    const dbSport = await this.repo.findSportBySlug(sport);
    if (!dbSport) return { apiCalls: 0, updated: 0, zombies: 0 };

    // Watermark: lower bound of the scan window.
    // NULL on first run → scan from epoch (full history cleanup).
    // After each successful run → advanced to cutoff.
    const watermark: Date = dbSport.stale_watermark ?? new Date(0);

    // Find distinct dates in [watermark, cutoff[ with SCHEDULED or stuck-LIVE stale fixtures
    // LIVE fixtures past their threshold are stuck (service was down when match ended)
    const staleFixtures = await this.repo.findStaleFixtures(dbSport.id, watermark, cutoff);

    if (staleFixtures.length === 0) {
      // No stale fixtures in window — advance watermark to current cutoff
      await this.advanceWatermark(dbSport.id, cutoff);
      return { apiCalls: 0, updated: 0, zombies: 0 };
    }

    const staleDates = [
      ...new Set(staleFixtures.map((f) => f.scheduled_at.toISOString().split('T')[0])),
    ].sort();

    let apiCalls = 0;
    let updated = 0;
    let zombies = 0;
    let liveCount = 0;

    // Batch all stale dates into a single API call (from earliest to latest)
    // instead of one call per date — avoids rate limiting and reduces latency
    const fromDate = staleDates[0];
    const toDate = staleDates[staleDates.length - 1];
    const rawFixtures = await this.allSports.getFixtures(sport, fromDate, toDate);
    apiCalls++;

    if (rawFixtures.length > 0) {
      for (const raw of rawFixtures) {
        try {
          // skipLive=false: these fixtures are past their threshold, they are no longer
          // actively live — stale-resolver takes ownership to resolve them
          await this.upsert.upsertFixture(sport, raw, { skipLive: false });
          updated++;
          const status = this.adapters.get(sport).toFixtureStatus(raw);
          if (status === 'LIVE') liveCount++;
        } catch (err) {
          this.logger.warn(
            `stale-resolver(${sport}) upsert error for ${raw.event_key}: ${err.message}`,
          );
        }
      }
    }

    // Zombie-close any fixture still SCHEDULED after the upsert pass — covers two cases:
    //   1. API returned empty for this date (nothing to upsert)
    //   2. API returned data but the fixture still shows SCHEDULED (no final result from AllSports)
    //      e.g. postponed/cancelled matches with empty event_status and event_final_result="-"
    for (const date of staleDates) {
      const dateMs = new Date(date).getTime();
      if (now - dateMs > ZOMBIE_THRESHOLD_MS) {
        zombies += await this.forceCloseZombies(sport, dbSport.id, date);
      } else if (rawFixtures.length === 0) {
        this.logger.warn(
          `stale-resolver(${sport}, ${date}): empty response — too recent for zombie close, skipping`,
        );
      }
    }

    if (liveCount > 0) {
      await this.livescoreQueue.add(
        'poll',
        { sport },
        { attempts: 4, backoff: { type: 'exponential', delay: 1000 }, removeOnComplete: true },
      );
    }

    // Advance watermark only after complete successful run
    await this.advanceWatermark(dbSport.id, cutoff);

    this.logger.log(
      `stale-resolver(${sport}): watermark=${watermark.toISOString()}, cutoff=${cutoff.toISOString()}, ` +
      `dates=[${staleDates.join(', ')}], apiCalls=${apiCalls}, updated=${updated}, zombies=${zombies}`,
    );

    return { apiCalls, updated, zombies };
  }

  /**
   * Force-close all SCHEDULED fixtures on a given date as FINISHED with null score.
   * Used when AllSports returns empty for a date older than 24h (zombie fixtures).
   */
  private async forceCloseZombies(sport: SportType, sportId: string, date: string): Promise<number> {
    const dayStart = new Date(`${date}T00:00:00Z`);
    const dayEnd = new Date(`${date}T23:59:59Z`);

    const zombieFixtures = await this.repo.findZombieFixtures(sportId, dayStart, dayEnd);

    for (const fixture of zombieFixtures) {
      await this.stateMachine.transition(fixture.id, 'FINISHED', undefined);
      this.logger.warn(
        `stale-resolver(${sport}, ${date}): zombie-force-close { fixtureId: ${fixture.id}, externalId: ${fixture.external_id} }`,
      );
    }

    return zombieFixtures.length;
  }

  private async advanceWatermark(sportId: string, cutoff: Date): Promise<void> {
    await this.repo.updateSportWatermark(sportId, cutoff);
  }
}
