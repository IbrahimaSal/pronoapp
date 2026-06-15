import { Inject, Injectable, Logger } from '@nestjs/common';
import { SportType, FixtureStatus } from '@prisma/client-ds';
import { Redis } from 'ioredis';
import { AllSportsApiService, RawFixture } from '../allsportsapi/allsportsapi.service';
import { AdapterRegistry } from './adapters/adapter.registry';
import { FixtureRepository } from './repositories/fixture.repository';
import { SyncLogRepository } from './repositories/sync-log.repository';
import { REDIS_CLIENT } from '../shared/redis/redis.provider';
import { isCurrentSeason } from '../shared/season/season.utils';

const SPORTS: SportType[] = ['FOOTBALL', 'BASKETBALL', 'TENNIS'];

/** How far back to look when no sync log exists (days). */
const DEFAULT_LOOKBACK_DAYS = 30;

@Injectable()
export class CatchUpService {
  private readonly logger = new Logger(CatchUpService.name);

  constructor(
    private readonly allSports: AllSportsApiService,
    private readonly adapters: AdapterRegistry,
    private readonly repo: FixtureRepository,
    private readonly syncLog: SyncLogRepository,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  /**
   * Run on application bootstrap.
   * Replicates `make db-update-seed`: fetches missed fixtures since the last
   * known update window and force-writes status + score, bypassing the state
   * machine. Reliable even after multi-day outages.
   */
  async run(): Promise<void> {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    const todayStr = today.toISOString().slice(0, 10);

    let totalUpdated = 0;
    let totalCreated = 0;

    for (const sport of SPORTS) {
      try {
        const { updated, created } = await this.catchUpSport(sport, todayStr);
        totalUpdated += updated;
        totalCreated += created;
      } catch (err) {
        this.logger.error(`catch-up(${sport}) failed: ${err.message}`, err.stack);
      }
    }

    this.logger.log(`catch-up complete: +${totalCreated} created, ~${totalUpdated} updated`);
  }

  private async catchUpSport(
    sport: SportType,
    toStr: string,
  ): Promise<{ updated: number; created: number }> {
    const dbSport = await this.repo.findSportBySlug(sport);
    if (!dbSport) return { updated: 0, created: 0 };

    // Determine window start from last UPDATE_SEED log, then FIRST_SEED, then default
    let fromDate: Date;
    const lastUpdate = await this.syncLog.getLastUpdateLog(sport);
    if (lastUpdate) {
      fromDate = lastUpdate.to_date ?? lastUpdate.executed_at;
    } else {
      const firstSeed = await this.syncLog.getLastFirstSeed();
      fromDate = firstSeed
        ? firstSeed.executed_at
        : new Date(Date.now() - DEFAULT_LOOKBACK_DAYS * 86400_000);
    }

    const fromStr = fromDate.toISOString().slice(0, 10);
    this.logger.log(`catch-up(${sport}): window ${fromStr} → ${toStr}`);

    // AllSports global endpoint rejects windows > 15 days — chunk into ≤14-day segments.
    const allFixtures: RawFixture[] = [];
    const windowEnd = new Date(toStr + 'T23:59:59Z');
    let cursor = new Date(fromStr + 'T00:00:00Z');
    while (cursor < windowEnd) {
      const chunkEnd = new Date(Math.min(
        cursor.getTime() + 14 * 86400_000,
        windowEnd.getTime(),
      ));
      const chunk = await this.allSports.getFixtures(
        sport,
        cursor.toISOString().slice(0, 10),
        chunkEnd.toISOString().slice(0, 10),
      );
      allFixtures.push(...chunk);
      cursor = chunkEnd;
    }

    if (allFixtures.length === 0) {
      this.logger.warn(`catch-up(${sport}): AllSports returned 0 fixtures for window`);
      return { updated: 0, created: 0 };
    }

    const adapter = this.adapters.get(sport);

    // Pre-load competitions into a map (avoids N+1 queries)
    const allComps = await this.repo.findAllCompetitionsForSport(dbSport.id);
    const compByExtId = new Map(allComps.map((c) => [c.external_id, c]));

    let updated = 0;
    let created = 0;

    for (const raw of allFixtures) {
      try {
        const extLeagueId = adapter.toCompetitionExternalId(raw);
        const dbComp = compByExtId.get(extLeagueId);
        if (!dbComp) continue;

        const scheduledAt = adapter.toScheduledAt(raw);
        if (!isCurrentSeason(sport, raw.league_season, scheduledAt)) continue; // Mauvaise saison

        // Auto-extend season_end when a valid fixture is scheduled beyond the stored value.
        if (dbComp.season_end && scheduledAt > dbComp.season_end) {
          this.logger.log(`Extending season_end for "${dbComp.name}": ${dbComp.season_end.toISOString().slice(0, 10)} → ${scheduledAt.toISOString().slice(0, 10)}`);
          await this.repo.extendSeasonEnd(dbComp.id, scheduledAt);
          dbComp.season_end = scheduledAt;
        }

        const externalId   = String(raw.event_key);
        const newStatus    = adapter.toFixtureStatus(raw) as FixtureStatus;
        const participants = adapter.toParticipants(raw);
        const [home, away] = (raw.event_final_result ?? '- -').split(' - ');
        const homeScore = parseInt(home?.trim() ?? '', 10);
        const awayScore = parseInt(away?.trim() ?? '', 10);
        const matchday  = raw.event_round
          ? parseInt(raw.event_round.replace(/\D/g, ''), 10) || null
          : null;

        const existing = await this.repo.findFixtureByExternalId(dbSport.id, externalId);

        await this.repo.upsertFixtureStatusDirect(dbSport.id, externalId, dbComp.id, {
          homeName:   participants.homeName,
          awayName:   participants.awayName,
          homeLogo:   participants.homeLogo ?? null,
          awayLogo:   participants.awayLogo ?? null,
          scheduledAt,
          status:     newStatus,
          homeScore:  isNaN(homeScore) ? null : homeScore,
          awayScore:  isNaN(awayScore) ? null : awayScore,
          matchday:   isNaN(matchday!) ? null : matchday,
          round:      raw.event_round ?? null,
        });

        if (!existing) {
          created++;
        } else if (existing.status !== newStatus) {
          updated++;
          // If the fixture was LIVE and is now closed, clean up Redis live keys
          if (existing.status === 'LIVE' && newStatus !== 'LIVE') {
            await this.redis.del(`fixture:${existing.id}:live`);
            await this.redis.del(`live:score:allsports-${sport.toLowerCase()}-${externalId}`);
            await this.redis.decr('worker:live-count');
            this.logger.log(`catch-up(${sport}): closed stale LIVE fixture ${existing.id} → ${newStatus}`);
          }
        }
      } catch (err) {
        this.logger.warn(`catch-up(${sport}) fixture ${raw.event_key}: ${err.message}`);
      }
    }

    // Record log so next run starts from today
    await this.syncLog.createLog({
      type:        'UPDATE_SEED',
      sport,
      from_date:   fromDate,
      to_date:     new Date(),
      competitions: 0,
      fixtures:    created + updated,
      details:     { created, updated, source: 'catch-up-bootstrap' },
    });

    this.logger.log(`catch-up(${sport}): +${created} created, ~${updated} updated`);
    return { updated, created };
  }
}
