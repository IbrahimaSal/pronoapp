import { Inject, Logger } from '@nestjs/common';
import { Processor, WorkerHost, InjectQueue } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { FixtureStatus, SportType } from '@prisma/client-ds';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { REDIS_CLIENT } from '../../shared/redis/redis.provider';
import { AllSportsApiService, RawFixture } from '../../allsportsapi/allsportsapi.service';
import { AdapterRegistry } from '../adapters/adapter.registry';
import { FixtureStateMachine } from '../state-machine/fixture.state-machine';

const SPORTS: SportType[] = ['FOOTBALL', 'BASKETBALL', 'TENNIS'];

@Processor('sync-daily')
export class SyncDailyConsumer extends WorkerHost {
  private readonly logger = new Logger(SyncDailyConsumer.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly allSports: AllSportsApiService,
    private readonly adapters: AdapterRegistry,
    private readonly stateMachine: FixtureStateMachine,
    @InjectQueue('livescore') private readonly livescoreQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<{ sport?: string }>): Promise<void> {
    const sportsToSync = job.data.sport
      ? [job.data.sport as SportType]
      : SPORTS;

    await Promise.all(sportsToSync.map((sport) => this.syncSport(sport)));
  }

  private async syncSport(sport: SportType): Promise<void> {
    const adapter = this.adapters.get(sport);
    const today = new Date().toISOString().split('T')[0];
    const nextWeek = new Date(Date.now() + 7 * 86400_000).toISOString().split('T')[0];

    // Check schedule sync rate limit (once per hour)
    const scheduleKey = `worker:last-schedule-sync:${sport}`;
    const lastSync = await this.redis.get(scheduleKey);
    const rawFixtures: RawFixture[] = [];

    // Always fetch today's fixtures for status updates
    const todayFixtures = await this.allSports.getFixtures(sport as any, today, today);
    rawFixtures.push(...todayFixtures);

    // Fetch upcoming fixtures once per hour
    if (!lastSync) {
      const upcoming = await this.allSports.getFixtures(sport as any, today, nextWeek);
      rawFixtures.push(...upcoming);
      await this.redis.setex(scheduleKey, 3600, Date.now().toString());
    }

    let liveCount = 0;

    for (const raw of rawFixtures) {
      try {
        await this.upsertFixture(sport, raw, adapter);
        const status = adapter.toFixtureStatus(raw);
        if (status === 'LIVE') liveCount++;
      } catch (err) {
        this.logger.warn(`syncSport(${sport}) upsert error for ${raw.event_key}: ${err.message}`);
      }
    }

    if (liveCount > 0) {
      await this.livescoreQueue.add('poll', { sport }, {
        attempts: 4,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: true,
      });
    }

    this.logger.log(`syncSport(${sport}): ${rawFixtures.length} fixtures processed, ${liveCount} live`);
  }

  private async upsertFixture(sport: SportType, raw: RawFixture, adapter: any): Promise<void> {
    const dbSport = await this.getOrCreateSport(sport);
    const competition = await this.getOrCreateCompetition(dbSport.id, raw, adapter);
    const participants = adapter.toParticipants(raw);
    const newStatus = adapter.toFixtureStatus(raw) as FixtureStatus;
    const scheduledAt = adapter.toScheduledAt(raw);
    const externalId = String(raw.event_key);

    const existing = await this.prisma.dsFixture.findFirst({
      where: { sport_id: dbSport.id, external_id: externalId },
    });

    if (!existing) {
      const [home, away] = (raw.event_final_result ?? '- -').split(' - ');
      await this.prisma.dsFixture.create({
        data: {
          sport_id: dbSport.id,
          competition_id: competition.id,
          external_id: externalId,
          home_name: participants.homeName,
          away_name: participants.awayName,
          home_logo: participants.homeLogo,
          away_logo: participants.awayLogo,
          scheduled_at: scheduledAt,
          status: newStatus,
          home_score: parseInt(home?.trim() ?? '', 10) || null,
          away_score: parseInt(away?.trim() ?? '', 10) || null,
        },
      });
    } else if (existing.status !== newStatus) {
      const liveHash = adapter.toLiveHash(raw);
      await this.stateMachine.transition(existing.id, newStatus, liveHash);
    } else if (existing.status === 'LIVE') {
      // Update live hash without status transition
      const liveHash = adapter.toLiveHash(raw);
      await this.stateMachine.updateLiveHash(existing.id, liveHash);
    }
  }

  private async getOrCreateSport(slug: SportType) {
    return this.prisma.dsSport.upsert({
      where: { slug },
      update: {},
      create: { slug },
    });
  }

  private async getOrCreateCompetition(sportId: string, raw: RawFixture, adapter: any) {
    const externalId = adapter.toCompetitionExternalId(raw);
    return this.prisma.dsCompetition.upsert({
      where: { sport_id_external_id: { sport_id: sportId, external_id: externalId } },
      update: { name: adapter.toCompetitionName(raw) },
      create: {
        sport_id: sportId,
        external_id: externalId,
        name: adapter.toCompetitionName(raw),
        country: adapter.toCompetitionCountry(raw),
      },
    });
  }
}
