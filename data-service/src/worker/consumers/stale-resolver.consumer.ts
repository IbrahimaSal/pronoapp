import { Logger } from '@nestjs/common';
import { Processor, WorkerHost, InjectQueue } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { SportType } from '@prisma/client-ds';
import { AllSportsApiService } from '../../allsportsapi/allsportsapi.service';
import { AdapterRegistry } from '../adapters/adapter.registry';
import { FixtureUpsertService } from '../fixture-upsert.service';
import { FixtureStateMachine } from '../state-machine/fixture.state-machine';
import { PrismaService } from '../../shared/prisma/prisma.service';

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
    private readonly prisma: PrismaService,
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

    const dbSport = await this.prisma.dsSport.findFirst({ where: { slug: sport } });
    if (!dbSport) return { apiCalls: 0, updated: 0, zombies: 0 };

    // Watermark: lower bound of the scan window.
    // NULL on first run → scan from epoch (full history cleanup).
    // After each successful run → advanced to cutoff.
    const watermark: Date = dbSport.stale_watermark ?? new Date(0);

    // Find distinct dates in [watermark, cutoff[ with SCHEDULED or stuck-LIVE stale fixtures
    // LIVE fixtures past their threshold are stuck (service was down when match ended)
    const staleFixtures = await this.prisma.dsFixture.findMany({
      where: {
        status: { in: ['SCHEDULED', 'LIVE'] },
        scheduled_at: { gte: watermark, lt: cutoff },
        sport_id: dbSport.id,
        competition: { is_live_tracked: true },
      },
      select: { scheduled_at: true },
    });

    if (staleFixtures.length === 0) {
      // No stale fixtures in window — advance watermark to current cutoff
      await this.advanceWatermark(dbSport.id, cutoff);
      return { apiCalls: 0, updated: 0, zombies: 0 };
    }

    const staleDates = [
      ...new Set(staleFixtures.map((f) => f.scheduled_at.toISOString().split('T')[0])),
    ];

    let apiCalls = 0;
    let updated = 0;
    let zombies = 0;
    let liveCount = 0;

    for (const date of staleDates) {
      const rawFixtures = await this.allSports.getFixtures(sport, date, date);
      apiCalls++;

      const dateMs = new Date(date).getTime();
      const isOlderThan24h = now - dateMs > ZOMBIE_THRESHOLD_MS;

      if (rawFixtures.length === 0) {
        if (isOlderThan24h) {
          zombies += await this.forceCloseZombies(sport, dbSport.id, date);
        } else {
          this.logger.warn(
            `stale-resolver(${sport}, ${date}): empty response — too recent for zombie close, skipping`,
          );
        }
        continue;
      }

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
            `stale-resolver(${sport}, ${date}) upsert error for ${raw.event_key}: ${err.message}`,
          );
        }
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

    const zombieFixtures = await this.prisma.dsFixture.findMany({
      where: {
        status: { in: ['SCHEDULED', 'LIVE'] },
        sport_id: sportId,
        scheduled_at: { gte: dayStart, lte: dayEnd },
        competition: { is_live_tracked: true },
      },
      select: { id: true, external_id: true },
    });

    for (const fixture of zombieFixtures) {
      await this.stateMachine.transition(fixture.id, 'FINISHED', undefined);
      this.logger.warn(
        `stale-resolver(${sport}, ${date}): zombie-force-close { fixtureId: ${fixture.id}, externalId: ${fixture.external_id} }`,
      );
    }

    return zombieFixtures.length;
  }

  private async advanceWatermark(sportId: string, cutoff: Date): Promise<void> {
    await this.prisma.dsSport.update({
      where: { id: sportId },
      data: { stale_watermark: cutoff },
    });
  }
}
