import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { SyncTeamsService } from './sync-teams.service';
import { SyncFixturesService } from './sync-fixtures.service';
import { ApiFootballService } from '../api-football.service';
import { ApiSportsMultiService } from '../api-sports-multi.service';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);

  constructor(
    private readonly syncTeams: SyncTeamsService,
    private readonly syncFixtures: SyncFixturesService,
    private readonly apiFootball: ApiFootballService,
    private readonly apiMulti: ApiSportsMultiService,
    private readonly prisma: PrismaService,
  ) {}

  // ─────────────────────────────────────────────────────────────────────────
  // CRONS — budget total: ~6 req/jour
  // ─────────────────────────────────────────────────────────────────────────

  // Teams: weekly Monday 3:00 — only when a new season starts
  // Budget: ~12 req/week = ~2 req/jour en moyenne
  @Cron('0 3 * * 1')
  async cronSyncTeams() {
    this.logger.log('[CRON] Weekly teams sync...');
    const r = await this.syncTeams.syncAllTeams();
    this.logger.log(`[CRON] Teams: ${r.synced} synced, ${r.errors} errors`);
  }

  // Today's results: once/day at 23:00 — only matches that started today
  // Budget: 4 req/jour (1 par sport, football+basketball+rugby+tennis)
  // NOTE: "Match starts in Nh" is computed from starts_at in DB — NO API call needed
  @Cron('0 23 * * *')
  async cronSyncTodayResults() {
    this.logger.log('[CRON] Daily results sync (today only)...');
    const r = await this.syncFixtures.syncTodayResults();
    this.logger.log(`[CRON] Results: ${r.synced} updated, ${r.errors} errors`);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // MANUAL TRIGGERS (admin endpoints)
  // ─────────────────────────────────────────────────────────────────────────

  /** Full season load — run ONCE per season, not on a cron */
  async triggerSyncFixtures() {
    return this.syncFixtures.syncAllFixtures();
  }

  /** Teams sync — use when a new season starts */
  async triggerSyncTeams() {
    return this.syncTeams.syncAllTeams();
  }

  /** Today's results only */
  async triggerSyncLive() {
    return this.syncFixtures.syncTodayResults();
  }

  /** Upcoming fixtures from today to end of season (all sports) */
  async triggerSyncUpcoming() {
    return this.syncFixtures.syncUpcomingFixtures();
  }

  /** Last N days for basketball + rugby (free plan workaround) */
  async triggerSyncRecent(days = 30) {
    return this.syncFixtures.syncRecentGames(days);
  }

  /** Full inventory of what's in DB + remaining API budget */
  async getStatus() {
    const [sports, eventsByStatus, competitorsBySport, events] = await Promise.all([
      this.prisma.sports.findMany({ select: { slug: true, name: true } }),
      this.prisma.events.groupBy({ by: ['status'], _count: { id: true } }),
      this.prisma.competitors.groupBy({ by: ['sport_id'], _count: { id: true } }),
      this.prisma.events.groupBy({
        by: ['status'],
        _count: { id: true },
        where: {
          season: { competition: { sport: { slug: { not: undefined } } } },
        },
      }),
    ]);

    // Per-sport event counts
    const perSport = await Promise.all(
      sports.map(async (sport) => {
        const counts = await this.prisma.events.groupBy({
          by: ['status'],
          where: { season: { competition: { sport: { slug: sport.slug } } } },
          _count: { id: true },
        });
        const scheduled = counts.find((c) => c.status === 'SCHEDULED')?._count.id ?? 0;
        const live      = counts.find((c) => c.status === 'LIVE')?._count.id ?? 0;
        const finished  = counts.find((c) => c.status === 'FINISHED')?._count.id ?? 0;

        const competitors = await this.prisma.competitors.count({
          where: { sport: { slug: sport.slug } },
        });

        const competitions = await this.prisma.competitions.count({
          where: { sport: { slug: sport.slug } },
        });

        return { sport: sport.slug, competitions, competitors, scheduled, live, finished };
      }),
    );

    return {
      cache: perSport,
      budget: {
        football:   { remaining: this.apiFootball.getRemainingRequests(), limit: 100, resetAt: 'midnight UTC' },
        basketball: { remaining: this.apiMulti.getRemainingRequests('basketball'), limit: 100, resetAt: 'midnight UTC' },
        rugby:      { remaining: this.apiMulti.getRemainingRequests('rugby'), limit: 100, resetAt: 'midnight UTC' },
        tennis:     { provider: 'N/A — free plan: no accessible tennis API', note: 'Upgrade required for tennis historical data' },
      },
      cronSchedule: {
        teams:   'Monday 03:00 UTC — ~12 req/week total',
        results: 'Daily 23:00 UTC — 4 req/day (1 per sport)',
        live:    'Via data-service Redis Stream — 0 req/day for API',
        note:    '"Match starts in Nh" is computed from starts_at in DB — never an API call',
      },
    };
  }
}
