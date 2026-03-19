import { Logger } from '@nestjs/common';
import { Processor, WorkerHost, InjectQueue } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { SportType } from '@prisma/client-ds';
import { AllSportsApiService, RawFixture } from '../../allsportsapi/allsportsapi.service';
import { AdapterRegistry } from '../adapters/adapter.registry';
import { FixtureUpsertService } from '../fixture-upsert.service';
import { PrismaService } from '../../shared/prisma/prisma.service';

const SPORTS: SportType[] = ['FOOTBALL', 'BASKETBALL', 'TENNIS'];

@Processor('sync-daily')
export class SyncDailyConsumer extends WorkerHost {
  private readonly logger = new Logger(SyncDailyConsumer.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly allSports: AllSportsApiService,
    private readonly adapters: AdapterRegistry,
    private readonly upsert: FixtureUpsertService,
    @InjectQueue('livescore') private readonly livescoreQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<{ mode?: 'full' | 'today'; sport?: string }>): Promise<void> {
    const mode = job.data.mode ?? 'full';
    const sportsToSync = job.data.sport ? [job.data.sport as SportType] : SPORTS;
    await Promise.all(sportsToSync.map((sport) => this.syncSport(sport, mode)));
  }

  private async syncSport(sport: SportType, mode: 'full' | 'today'): Promise<void> {
    const today = new Date().toISOString().split('T')[0];

    if (mode === 'today') {
      // Polling mode: skip entirely if no matches scheduled today
      const todayStart = new Date(`${today}T00:00:00Z`);
      const todayEnd = new Date(`${today}T23:59:59Z`);
      const dbSport = await this.prisma.dsSport.findFirst({ where: { slug: sport } });
      if (dbSport) {
        const count = await this.prisma.dsFixture.count({
          where: { sport_id: dbSport.id, scheduled_at: { gte: todayStart, lte: todayEnd } },
        });
        if (count === 0) {
          this.logger.debug(`syncSport(${sport}, today): no matches today — skip`);
          return;
        }
      }
    }

    const rawFixtures: RawFixture[] = await this.fetchFixtures(sport, today, mode);
    let liveCount = 0;

    for (const raw of rawFixtures) {
      try {
        // In 'today' polling mode, livescore consumer owns LIVE fixtures — skip them here
        await this.upsert.upsertFixture(sport, raw, { skipLive: true });
        const status = this.adapters.get(sport).toFixtureStatus(raw);
        if (status === 'LIVE') liveCount++;
      } catch (err) {
        this.logger.warn(`syncSport(${sport}, ${mode}) upsert error for ${raw.event_key}: ${err.message}`);
      }
    }

    if (liveCount > 0) {
      await this.livescoreQueue.add(
        'poll',
        { sport },
        { attempts: 4, backoff: { type: 'exponential', delay: 1000 }, removeOnComplete: true },
      );
    }

    this.logger.log(`syncSport(${sport}, ${mode}): ${rawFixtures.length} fixtures processed, ${liveCount} live`);
  }

  private async fetchFixtures(sport: SportType, today: string, mode: 'full' | 'today'): Promise<RawFixture[]> {
    if (mode === 'today') {
      return this.allSports.getFixtures(sport, today, today);
    }
    // Full mode: fetch today + next 7 days
    const nextWeek = new Date(Date.now() + 7 * 86400_000).toISOString().split('T')[0];
    return this.allSports.getFixtures(sport, today, nextWeek);
  }
}
