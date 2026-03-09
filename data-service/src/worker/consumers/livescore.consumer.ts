import { Inject, Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Redis } from 'ioredis';
import { FixtureStatus, SportType } from '@prisma/client-ds';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { REDIS_CLIENT } from '../../shared/redis/redis.provider';
import { AllSportsApiService } from '../../allsportsapi/allsportsapi.service';
import { AdapterRegistry } from '../adapters/adapter.registry';
import { FixtureStateMachine } from '../state-machine/fixture.state-machine';

const SPORTS: SportType[] = ['FOOTBALL', 'BASKETBALL', 'TENNIS'];
// Track missed cycles per fixture to detect gone-live → gone-missing
const missedCycles = new Map<string, number>();

@Processor('livescore')
export class LivescoreConsumer extends WorkerHost {
  private readonly logger = new Logger(LivescoreConsumer.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly allSports: AllSportsApiService,
    private readonly adapters: AdapterRegistry,
    private readonly stateMachine: FixtureStateMachine,
  ) {
    super();
  }

  async process(job: Job<{ sport?: string }>): Promise<void> {
    const liveCount = parseInt(await this.redis.get('worker:live-count') ?? '0', 10);
    if (liveCount === 0) {
      this.logger.debug('No live fixtures — skipping livescore poll');
      return;
    }

    const sportsToSync = job.data.sport
      ? [job.data.sport as SportType]
      : SPORTS;

    await Promise.all(sportsToSync.map((sport) => this.pollSport(sport)));
  }

  private async pollSport(sport: SportType): Promise<void> {
    const adapter = this.adapters.get(sport);
    const rawFixtures = await this.allSports.getLivescore(sport as any);

    const seenIds = new Set<string>();

    for (const raw of rawFixtures) {
      const externalId = String(raw.event_key);
      seenIds.add(externalId);

      const dbSport = await this.prisma.dsSport.findUnique({ where: { slug: sport } });
      if (!dbSport) continue;

      const fixture = await this.prisma.dsFixture.findFirst({
        where: { sport_id: dbSport.id, external_id: externalId },
      });
      if (!fixture) continue;

      const newStatus = adapter.toFixtureStatus(raw) as FixtureStatus;
      const liveHash = adapter.toLiveHash(raw);

      missedCycles.delete(fixture.id);

      if (fixture.status !== newStatus) {
        await this.stateMachine.transition(fixture.id, newStatus, liveHash);
      } else if (newStatus === 'LIVE') {
        await this.stateMachine.updateLiveHash(fixture.id, liveHash);
      }
    }

    // Detect fixtures that were LIVE but are no longer in livescore feed
    const liveFixtures = await this.prisma.dsFixture.findMany({
      where: {
        sport: { slug: sport },
        status: 'LIVE',
      },
    });

    for (const fixture of liveFixtures) {
      if (!seenIds.has(fixture.external_id)) {
        const missed = (missedCycles.get(fixture.id) ?? 0) + 1;
        missedCycles.set(fixture.id, missed);

        if (missed >= 2) {
          // Fallback: fetch individual fixture
          this.logger.warn(`fixture ${fixture.id} missing from livescore — fetching individually`);
          const raw = await this.allSports.getFixtureById(sport as any, fixture.external_id);
          if (raw) {
            const newStatus = adapter.toFixtureStatus(raw) as FixtureStatus;
            const liveHash = adapter.toLiveHash(raw);
            await this.stateMachine.transition(fixture.id, newStatus, liveHash);
          }
          missedCycles.delete(fixture.id);
        }
      }
    }
  }
}
