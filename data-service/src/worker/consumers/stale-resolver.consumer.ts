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

    const watermark: Date = dbSport.stale_watermark ?? new Date(0);
    const staleFixtures = await this.repo.findStaleFixtures(dbSport.id, watermark, cutoff);

    let apiCalls = 0;
    let updated = 0;
    let zombies = 0;

    if (staleFixtures.length > 0) {
      const staleDates = [
        ...new Set(staleFixtures.map((f) => f.scheduled_at.toISOString().split('T')[0])),
      ].sort();

      const fromDate = staleDates[0];
      const toDate = staleDates[staleDates.length - 1];
      const rawFixtures = await this.allSports.getFixtures(sport, fromDate, toDate);
      apiCalls++;

      let liveCount = 0;
      if (rawFixtures.length > 0) {
        for (const raw of rawFixtures) {
          try {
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

      // Zombie-close fixtures still SCHEDULED after upsert pass (empty status from AllSports,
      // e.g. postponed/cancelled with event_status="" and event_final_result="-")
      for (const date of staleDates) {
        // Use end-of-day (23:59:59Z) as reference: a date is a zombie only when even
        // its last possible match is older than the zombie threshold.
        const endOfDayMs = new Date(`${date}T23:59:59Z`).getTime();
        if (now - endOfDayMs > ZOMBIE_THRESHOLD_MS) {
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

      this.logger.log(
        `stale-resolver(${sport}): watermark=${watermark.toISOString()}, cutoff=${cutoff.toISOString()}, ` +
        `dates=[${staleDates.join(', ')}], apiCalls=${apiCalls}, updated=${updated}, zombies=${zombies}`,
      );
    }

    await this.advanceWatermark(dbSport.id, cutoff);

    // Orphan sweep: fixtures that slipped below the watermark before crossing the zombie
    // threshold are permanently invisible to findStaleFixtures. This pass closes them
    // unconditionally, bypassing the watermark.
    zombies += await this.sweepOrphanZombies(sport, dbSport.id);

    return { apiCalls, updated, zombies };
  }

  private async sweepOrphanZombies(sport: SportType, sportId: string): Promise<number> {
    const before = new Date(Date.now() - ZOMBIE_THRESHOLD_MS);
    const orphans = await this.repo.findOrphanZombies(sportId, before);
    let count = 0;
    for (const fixture of orphans) {
      await this.stateMachine.transition(fixture.id, 'FINISHED', undefined);
      this.logger.warn(
        `stale-resolver(${sport}): orphan-zombie-close { fixtureId: ${fixture.id}, externalId: ${fixture.external_id} }`,
      );
      count++;
    }
    return count;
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
