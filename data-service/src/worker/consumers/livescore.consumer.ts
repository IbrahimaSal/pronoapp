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

  private fmt(home: string, homeScore: string, awayScore: string, away: string, time: string): string {
    const h = home.padEnd(22).slice(0, 22);
    const a = away.padEnd(22).slice(0, 22);
    const s = `${homeScore} – ${awayScore}`;
    return `  ${h}  ${s.padEnd(8)}  ${a}  ${time}`;
  }

  private async pollSport(sport: SportType): Promise<void> {
    const adapter = this.adapters.get(sport);
    const rawFixtures = await this.allSports.getLivescore(sport as any);

    const dbSport = await this.prisma.dsSport.findUnique({ where: { slug: sport } });
    const seenIds = new Set<string>();

    // ── AllSports feed ──────────────────────────────────────────────────────
    this.logger.log(`┌─ [${sport}] poll ─ ${rawFixtures.length} fixture(s) from AllSports`);

    if (dbSport) {
      let lastCompetition = '';

      for (const raw of rawFixtures) {
        const externalId = String(raw.event_key);
        seenIds.add(externalId);

        const fixture = await this.prisma.dsFixture.findFirst({
          where: {
            sport_id: dbSport.id,
            external_id: externalId,
            competition: { is_live_tracked: true },
          },
          include: { competition: true },
        });
        if (!fixture) continue;

        const newStatus = adapter.toFixtureStatus(raw) as FixtureStatus;
        const liveHash = adapter.toLiveHash(raw);

        const compName = fixture.competition.name;
        if (compName !== lastCompetition) {
          this.logger.log(`│  📋 ${sport} · ${compName}`);
          lastCompetition = compName;
        }

        const time = liveHash.minute ? `${liveHash.minute}'` : (liveHash.period ?? '');
        this.logger.log(
          `│  ` + this.fmt(
            fixture.home_name,
            liveHash.homeScore ?? '0',
            liveHash.awayScore ?? '0',
            fixture.away_name,
            `${time} [${newStatus}]`,
          ),
        );

        missedCycles.delete(fixture.id);

        if (fixture.status !== newStatus) {
          await this.stateMachine.transition(fixture.id, newStatus, liveHash);
        } else if (newStatus === 'LIVE') {
          await this.stateMachine.updateLiveHash(fixture.id, liveHash);
        }

        // Write live data (events, stats, period scores) during LIVE
        if (newStatus === 'LIVE') {
          const eventsJson = adapter.toEventsJson?.(raw) ?? null;
          const statsJson = adapter.toStatsJson?.(raw) ?? null;
          if (eventsJson !== null || statsJson !== null) {
            await this.prisma.dsFixture.update({
              where: { id: fixture.id },
              data: {
                ...(eventsJson !== null ? { events_json: eventsJson as any } : {}),
                ...(statsJson !== null ? { stats_json: statsJson as any } : {}),
              },
            });
          }

          // Upsert period scores (tennis sets / basket quarters)
          const scores = adapter.toScores(raw);
          if (scores.length > 0) {
            await Promise.all(
              scores.map((score) =>
                this.prisma.dsFixtureScore.upsert({
                  where: { fixture_id_period: { fixture_id: fixture.id, period: score.period } },
                  update: { home_score: score.homeScore, away_score: score.awayScore },
                  create: { fixture_id: fixture.id, period: score.period, home_score: score.homeScore, away_score: score.awayScore },
                }),
              ),
            );
          }
        }
      }
    }

    // ── LIVE in DB ──────────────────────────────────────────────────────────
    const liveFixtures = await this.prisma.dsFixture.findMany({
      where: {
        sport: { slug: sport },
        status: 'LIVE',
        competition: { is_live_tracked: true },
      },
      include: { competition: true },
      orderBy: [{ competition: { name: 'asc' } }, { scheduled_at: 'asc' }],
    });

    this.logger.log(`└─ [${sport}] LIVE in DB: ${liveFixtures.length}`);

    if (liveFixtures.length > 0) {
      let lastComp = '';
      for (const f of liveFixtures) {
        if (f.competition.name !== lastComp) {
          this.logger.log(`   📋 ${sport} · ${f.competition.name}`);
          lastComp = f.competition.name;
        }
        this.logger.log(
          `   ` + this.fmt(
            f.home_name,
            String(f.home_score ?? 0),
            String(f.away_score ?? 0),
            f.away_name,
            f.period ?? '',
          ),
        );
      }
    }

    // ── Missed-cycle fallback ───────────────────────────────────────────────
    for (const fixture of liveFixtures) {
      if (!seenIds.has(fixture.external_id)) {
        const missed = (missedCycles.get(fixture.id) ?? 0) + 1;
        missedCycles.set(fixture.id, missed);

        if (missed >= 2) {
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
