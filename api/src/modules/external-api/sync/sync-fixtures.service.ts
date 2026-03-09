import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { ApiFootballService } from '../api-football.service';
import { ApiSportsMultiService, TheSportsDbApiService } from '../api-sports-multi.service';
import { AllSportsApiService } from '../allsports-api.service';
import {
  SLUG_TO_LEAGUE_ID,
  LEAGUE_MAPPING,
  mapFixtureStatus,
  mapFixtureResult,
  ApiFootballFixture,
} from '../mappers/api-football.mapper';
import {
  BASKETBALL_LEAGUE_MAPPING,
  RUGBY_LEAGUE_MAPPING,
  ApiSportsGame,
  mapMultiSportStatus,
} from '../mappers/api-sports-multi.mapper';
import {
  mapAllSportsStatus,
  parseBasketballScore,
  parseTennisSetsScore,
} from '../mappers/allsports.mapper';
import { EventStatus } from '@prisma/client';
import { randomUUID } from 'crypto';

// AllSports NBA league ID
const ALLSPORTS_NBA_LEAGUE_ID = 766;

@Injectable()
export class SyncFixturesService {
  private readonly logger = new Logger(SyncFixturesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly apiFootball: ApiFootballService,
    private readonly apiMulti: ApiSportsMultiService,
    private readonly tsdb: TheSportsDbApiService,
    private readonly allSports: AllSportsApiService,
  ) {}

  // ─────────────────────────────────────────────────────────────────────────
  // PUBLIC: full season load (manual trigger, once per season)
  // Budget: 1 req per league (football: 11, basketball: 1, rugby: 5, tennis: 2)
  // ─────────────────────────────────────────────────────────────────────────

  async syncAllFixtures(): Promise<{ synced: number; errors: number }> {
    // Season date ranges
    const M = new Date().getMonth();
    const Y = new Date().getFullYear();
    const BY = M < 9 ? Y - 1 : Y; // basketball/rugby season base year
    const basketFrom = `${BY}-10-01`;
    const basketTo   = `${BY + 1}-06-30`;

    const [football, basketball, rugby, tennis] = await Promise.all([
      this.syncFootballFixtures(),
      this.syncBasketballAllSports(basketFrom, basketTo),      // AllSports — 1 req, full season
      this.syncMultiSportFixtures('rugby'),
      this.syncTennisAllSports(),                              // AllSports — 1 req
    ]);
    return {
      synced: football.synced + basketball.synced + rugby.synced + tennis.synced,
      errors: football.errors + basketball.errors + rugby.errors + tennis.errors,
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // PUBLIC: upcoming fixtures from today to end of season (manual trigger)
  // Football: 13 req (1/league) | Basketball: 1 req | Tennis: 1 req | Rugby: 30 req
  // ─────────────────────────────────────────────────────────────────────────

  async syncUpcomingFixtures(): Promise<{ synced: number; errors: number }> {
    const today = new Date().toISOString().split('T')[0];
    const M = new Date().getMonth();
    const Y = new Date().getFullYear();
    const BY = M < 9 ? Y - 1 : Y;

    // Football free plan only allows date queries within a 3-day window (season endpoint blocked for 2025+)
    // Use date-based approach for yesterday + today + next 2 days (4 req total)
    const [football, basketball, tennis, rugby] = await Promise.all([
      this.syncUpcomingFootball(3),                             // API-Football date queries, 4 req (today+3)
      this.syncBasketballAllSports(today, `${BY + 1}-06-30`),  // AllSports, 1 req
      this.syncTennisAllSports(today, `${Y}-11-30`),           // AllSports, 1 req
      this.syncUpcomingRugby(30),                              // API-Sports, 30 req (next 30 days)
    ]);
    return {
      synced: football.synced + basketball.synced + tennis.synced + rugby.synced,
      errors: football.errors + basketball.errors + tennis.errors + rugby.errors,
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // PUBLIC: today's results only (daily cron 23:00)
  // Only touches matches that STARTED today — never re-fetches future fixtures
  // Budget: 4 req/day total (1 per sport)
  // ─────────────────────────────────────────────────────────────────────────

  async syncTodayResults(): Promise<{ synced: number; errors: number }> {
    const today = new Date().toISOString().split('T')[0];
    const [footballResults, footballUpcoming, basketball, rugby, tennis] = await Promise.all([
      this.syncFootballToday(today),                           // Today results only, 1 req
      this.syncUpcomingFootball(3),                            // Next 3 days fixtures, 3 req
      this.syncBasketballAllSports(today, today),              // AllSports — 1 req
      this.syncMultiSportToday('rugby', today, RUGBY_LEAGUE_MAPPING, true), // update-only for results
      this.syncTennisAllSports(today, today),                  // AllSports — 1 req
    ]);
    return {
      synced: footballResults.synced + footballUpcoming.synced + basketball.synced + rugby.synced + tennis.synced,
      errors: footballResults.errors + footballUpcoming.errors + basketball.errors + rugby.errors + tennis.errors,
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // PUBLIC: sync the last N days for basketball + rugby (free plan workaround)
  // The free API-Sports plan doesn't allow season queries, but date queries work.
  // Budget: days × 2 req (1 basketball + 1 rugby per day)
  // ─────────────────────────────────────────────────────────────────────────

  async syncRecentGames(days = 30): Promise<{ synced: number; errors: number; daysProcessed: number }> {
    const today = new Date().toISOString().split('T')[0];
    const from  = new Date(Date.now() - days * 86400000).toISOString().split('T')[0];

    // Basketball: AllSports date range = 1 req (not N×1 API-Sports req)
    const basketball = await this.syncBasketballAllSports(from, today);

    // Football: date-based (free plan blocks season endpoint for 2025+), 1 req/day
    // Also fixes stale SCHEDULED/LIVE events from past days
    let footballSynced = 0; let footballErrors = 0;
    for (let i = 1; i <= days; i++) {
      const d = new Date(Date.now() - i * 86400000).toISOString().split('T')[0];
      const r = await this.syncFootballToday(d);
      footballSynced += r.synced; footballErrors += r.errors;
    }

    // Rugby: API-Sports day by day (free plan — no season/range endpoint)
    let rugbySynced = 0; let rugbyErrors = 0;
    for (let i = 0; i < days; i++) {
      const d = new Date(Date.now() - i * 86400000).toISOString().split('T')[0];
      const r = await this.syncMultiSportToday('rugby', d, RUGBY_LEAGUE_MAPPING);
      rugbySynced += r.synced; rugbyErrors += r.errors;
    }

    const synced = basketball.synced + footballSynced + rugbySynced;
    const errors = basketball.errors + footballErrors + rugbyErrors;
    this.logger.log(`syncRecentGames: ${days} days → ${synced} upserted`);
    return { synced, errors, daysProcessed: days };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // FOOTBALL – full season
  // ─────────────────────────────────────────────────────────────────────────

  private async syncFootballFixtures(): Promise<{ synced: number; errors: number }> {
    let synced = 0; let errors = 0;
    const sport = await this.prisma.sports.findUnique({ where: { slug: 'football' } });
    if (!sport) return { synced: 0, errors: 1 };

    const competitions = await this.prisma.competitions.findMany({
      where: { sport_id: sport.id, slug: { in: Object.keys(SLUG_TO_LEAGUE_ID) } },
      include: { seasons: { where: { is_active: true }, take: 1, orderBy: { start_date: 'desc' } } },
    });

    for (const comp of competitions) {
      const season = comp.seasons[0];
      if (!season) continue;
      const leagueId = SLUG_TO_LEAGUE_ID[comp.slug];
      const year = parseInt(season.name.split('-')[0], 10);
      try {
        let fixtures = await this.apiFootball.getFixtures(leagueId, year);
        if (!fixtures?.length) fixtures = await this.apiFootball.getFixtures(leagueId, year - 1);
        if (!fixtures?.length) continue;
        const r = await this.upsertFootballFixtures(fixtures, season.id, comp.id, sport.id);
        synced += r.synced; errors += r.errors;
        this.logger.log(`[football] ${comp.slug}: ${r.synced} fixtures`);
      } catch (e: any) { this.logger.error(`[football] ${comp.slug}: ${e.message}`); errors++; }
    }
    return { synced, errors };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // BASKETBALL — AllSports (remplace API-Sports pour le free plan)
  // 1 requête pour toute la saison NBA. from/to: "YYYY-MM-DD"
  // ─────────────────────────────────────────────────────────────────────────

  private async syncBasketballAllSports(from: string, to: string): Promise<{ synced: number; errors: number }> {
    const sport = await this.prisma.sports.findUnique({ where: { slug: 'basketball' } });
    if (!sport) return { synced: 0, errors: 1 };

    const comp = await this.prisma.competitions.findUnique({
      where: { slug: 'nba' },
      include: { seasons: { where: { is_active: true }, take: 1, orderBy: { start_date: 'desc' } } },
    });
    if (!comp?.seasons[0]) return { synced: 0, errors: 1 };
    const season = comp.seasons[0];

    try {
      const games = await this.allSports.getBasketballFixtures(ALLSPORTS_NBA_LEAGUE_ID, from, to);
      if (!games.length) return { synced: 0, errors: 0 };

      let synced = 0; let errors = 0;
      for (const game of games) {
        try {
          const externalId = `allsports-bball-${game.event_key}`;
          const status = mapAllSportsStatus(game.event_status);
          const score = parseBasketballScore(game.event_final_result);
          const result = status === 'FINISHED' && score ? score : null;
          const startsAt = new Date(`${game.event_date}T${game.event_time || '00:00'}:00`);

          const existing = await this.prisma.events.findFirst({ where: { external_id: externalId } });
          if (existing) {
            if (!existing.points_calculated) {
              await this.prisma.events.update({
                where: { id: existing.id },
                data: { status, starts_at: startsAt, ...(result ? { result } : {}) },
              });
            }
            synced++;
          } else {
            const [home, away] = await Promise.all([
              this.findOrCreateCompetitor(sport.id, `allsports-bball-${game.home_team_key}`, game.event_home_team, game.home_team_logo, 'TEAM'),
              this.findOrCreateCompetitor(sport.id, `allsports-bball-${game.away_team_key}`, game.event_away_team, game.away_team_logo, 'TEAM'),
            ]);
            await this.prisma.events.create({
              data: {
                id: randomUUID(), season_id: season.id, competition_id: comp.id,
                home_competitor_id: home.id, away_competitor_id: away.id,
                starts_at: startsAt, status,
                result: result ?? undefined, external_id: externalId,
              },
            });
            synced++;
          }
        } catch (e: any) { this.logger.error(`upsert bball allsports ${game.event_key}: ${e.message}`); errors++; }
      }
      this.logger.log(`[basketball/allsports] ${from}→${to}: ${synced} upserted`);
      return { synced, errors };
    } catch (e: any) {
      this.logger.error(`[basketball/allsports] ${e.message}`);
      return { synced: 0, errors: 1 };
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // TENNIS — AllSports (remplace TheSportsDB qui ne marche pas)
  // Filtre ATP Singles par country_name. ~30j lookback + matchs à venir.
  // ─────────────────────────────────────────────────────────────────────────

  private async syncTennisAllSports(
    from?: string,
    to?: string,
  ): Promise<{ synced: number; errors: number }> {
    const sport = await this.prisma.sports.findUnique({ where: { slug: 'tennis' } });
    if (!sport) return { synced: 0, errors: 1 };

    const comp = await this.prisma.competitions.findUnique({
      where: { slug: 'atp-tour' },
      include: { seasons: { where: { is_active: true }, take: 1, orderBy: { start_date: 'desc' } } },
    });
    if (!comp?.seasons[0]) return { synced: 0, errors: 1 };
    const season = comp.seasons[0];

    // Default: last 30 days + next 90 days
    const defaultFrom = from ?? new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0];
    const defaultTo   = to   ?? new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0];

    try {
      const allMatches = await this.allSports.getTennisFixtures(defaultFrom, defaultTo);
      const atpMatches = allMatches.filter((m) => m.country_name === 'Atp Singles');
      if (!atpMatches.length) return { synced: 0, errors: 0 };

      let synced = 0; let errors = 0;
      for (const match of atpMatches) {
        try {
          const externalId = `allsports-tennis-${match.event_key}`;
          const status = mapAllSportsStatus(match.event_status);
          const score = parseTennisSetsScore(match.event_final_result);
          const result = status === 'FINISHED' && score ? score : null;
          const startsAt = new Date(`${match.event_date}T${match.event_time || '00:00'}:00`);

          const tournamentRound = match.league_name?.slice(0, 50) || undefined;
          const existing = await this.prisma.events.findFirst({ where: { external_id: externalId } });
          if (existing) {
            if (!existing.points_calculated) {
              await this.prisma.events.update({
                where: { id: existing.id },
                data: { status, ...(result ? { result } : {}), ...(tournamentRound ? { round: tournamentRound } : {}) },
              });
            }
            synced++;
          } else {
            const [home, away] = await Promise.all([
              this.findOrCreateCompetitor(sport.id, `allsports-tennis-p${match.first_player_key}`, match.event_first_player, null, 'INDIVIDUAL'),
              this.findOrCreateCompetitor(sport.id, `allsports-tennis-p${match.second_player_key}`, match.event_second_player, null, 'INDIVIDUAL'),
            ]);
            await this.prisma.events.create({
              data: {
                id: randomUUID(), season_id: season.id, competition_id: comp.id,
                home_competitor_id: home.id, away_competitor_id: away.id,
                starts_at: startsAt, status, round: tournamentRound,
                result: result ?? undefined, external_id: externalId,
              },
            });
            synced++;
          }
        } catch (e: any) { this.logger.error(`upsert tennis allsports ${match.event_key}: ${e.message}`); errors++; }
      }
      this.logger.log(`[tennis/allsports] ${defaultFrom}→${defaultTo}: ${synced} upserted`);
      return { synced, errors };
    } catch (e: any) {
      this.logger.error(`[tennis/allsports] ${e.message}`);
      return { synced: 0, errors: 1 };
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // RUGBY – full season (API-Sports date-based)
  // ─────────────────────────────────────────────────────────────────────────

  private async syncMultiSportFixtures(
    sportSlug: 'rugby',
  ): Promise<{ synced: number; errors: number }> {
    // Rugby: use sync-recent (date-based) since API-Sports free blocks season endpoint
    return this.syncRecentGamesForSport(sportSlug, 60);
  }

  private async syncRecentGamesForSport(
    sportSlug: 'basketball' | 'rugby',
    days: number,
  ): Promise<{ synced: number; errors: number }> {
    let synced = 0; let errors = 0;
    const leagueMapping = sportSlug === 'rugby' ? RUGBY_LEAGUE_MAPPING : BASKETBALL_LEAGUE_MAPPING;
    for (let i = 0; i < days; i++) {
      const d = new Date(Date.now() - i * 86400000).toISOString().split('T')[0];
      const r = await this.syncMultiSportToday(sportSlug, d, leagueMapping);
      synced += r.synced; errors += r.errors;
    }
    return { synced, errors };
  }

  // Rugby: next N days via API-Sports date queries (no season endpoint on free plan)
  private async syncUpcomingRugby(days = 30): Promise<{ synced: number; errors: number }> {
    let synced = 0; let errors = 0;
    for (let i = 0; i <= days; i++) {
      const d = new Date(Date.now() + i * 86400000).toISOString().split('T')[0];
      const r = await this.syncMultiSportToday('rugby', d, RUGBY_LEAGUE_MAPPING);
      synced += r.synced; errors += r.errors;
    }
    this.logger.log(`syncUpcomingRugby: next ${days} days → ${synced} upserted`);
    return { synced, errors };
  }


  // ─────────────────────────────────────────────────────────────────────────
  // TODAY RESULTS – Football
  // ─────────────────────────────────────────────────────────────────────────

  private async syncFootballToday(today: string): Promise<{ synced: number; errors: number }> {
    const fixtures = await this.apiFootball.getFixturesByDate(today);
    if (!fixtures?.length) return { synced: 0, errors: 0 };

    const trackedIds = new Set(Object.keys(LEAGUE_MAPPING).map(Number));
    const relevant = fixtures.filter((f) => trackedIds.has(f.league.id));
    if (!relevant.length) return { synced: 0, errors: 0 };

    const sport = await this.prisma.sports.findUnique({ where: { slug: 'football' } });
    if (!sport) return { synced: 0, errors: 1 };

    let synced = 0; let errors = 0;
    const byLeague = this.groupBy(relevant, (f) => f.league.id);

    for (const [leagueId, leagueFixtures] of byLeague) {
      const slug = LEAGUE_MAPPING[leagueId];
      if (!slug) continue;
      const comp = await this.prisma.competitions.findUnique({
        where: { slug },
        include: { seasons: { where: { is_active: true }, take: 1, orderBy: { start_date: 'desc' } } },
      });
      if (!comp?.seasons[0]) continue;
      const r = await this.upsertFootballFixtures(leagueFixtures, comp.seasons[0].id, comp.id, sport.id, true);
      synced += r.synced; errors += r.errors;
    }
    return { synced, errors };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // FOOTBALL – upcoming N days via date queries (free plan workaround)
  // API-Football free plan blocks season endpoint for 2025+, but date queries work.
  // Budget: N req (1 per day)
  // ─────────────────────────────────────────────────────────────────────────

  private async syncUpcomingFootball(days = 3): Promise<{ synced: number; errors: number }> {
    let synced = 0; let errors = 0;
    const sport = await this.prisma.sports.findUnique({ where: { slug: 'football' } });
    if (!sport) return { synced: 0, errors: 1 };
    const trackedIds = new Set(Object.keys(LEAGUE_MAPPING).map(Number));

    for (let i = 0; i <= days; i++) {
      const d = new Date(Date.now() + i * 86400000).toISOString().split('T')[0];
      const fixtures = await this.apiFootball.getFixturesByDate(d);
      if (!fixtures?.length) continue;

      const relevant = fixtures.filter((f) => trackedIds.has(f.league.id));
      if (!relevant.length) continue;

      const byLeague = this.groupBy(relevant, (f) => f.league.id);
      for (const [leagueId, leagueFixtures] of byLeague) {
        const slug = LEAGUE_MAPPING[leagueId];
        if (!slug) continue;
        const comp = await this.prisma.competitions.findUnique({
          where: { slug },
          include: { seasons: { where: { is_active: true }, take: 1, orderBy: { start_date: 'desc' } } },
        });
        if (!comp?.seasons[0]) continue;
        // onlyUpdateExisting=false → creates new upcoming fixtures
        const r = await this.upsertFootballFixtures(leagueFixtures, comp.seasons[0].id, comp.id, sport.id, false);
        synced += r.synced; errors += r.errors;
      }
    }
    this.logger.log(`syncUpcomingFootball: next ${days} days → ${synced} upserted`);
    return { synced, errors };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // TODAY RESULTS – Basketball / Rugby
  // ─────────────────────────────────────────────────────────────────────────

  private async syncMultiSportToday(
    sportSlug: 'basketball' | 'rugby',
    today: string,
    leagueMapping: Record<number, string>,
    onlyUpdateExisting = false,
  ): Promise<{ synced: number; errors: number }> {
    const games = await this.apiMulti.getGamesByDate(sportSlug, today);
    if (!games.length) return { synced: 0, errors: 0 };

    const trackedIds = new Set(Object.keys(leagueMapping).map(Number));
    const relevant = games.filter((g) => trackedIds.has(g.leagueId));
    if (!relevant.length) return { synced: 0, errors: 0 };

    const sport = await this.prisma.sports.findUnique({ where: { slug: sportSlug } });
    if (!sport) return { synced: 0, errors: 1 };

    let synced = 0; let errors = 0;
    const byLeague = this.groupBy(relevant, (g) => g.leagueId);

    for (const [leagueId, leagueGames] of byLeague) {
      const slug = leagueMapping[leagueId];
      if (!slug) continue;
      const comp = await this.prisma.competitions.findUnique({
        where: { slug },
        include: { seasons: { where: { is_active: true }, take: 1, orderBy: { start_date: 'desc' } } },
      });
      if (!comp?.seasons[0]) continue;
      const r = await this.upsertMultiSportGames(leagueGames, comp.seasons[0].id, comp.id, sport.id, sportSlug, onlyUpdateExisting);
      synced += r.synced; errors += r.errors;
    }
    return { synced, errors };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // TODAY RESULTS – Tennis
  // ─────────────────────────────────────────────────────────────────────────

  // syncTennisToday is replaced by syncTennisAllSports(today, today) inline in syncTodayResults

  // ─────────────────────────────────────────────────────────────────────────
  // UPSERT helpers
  // ─────────────────────────────────────────────────────────────────────────

  private async upsertFootballFixtures(
    fixtures: ApiFootballFixture[],
    seasonId: string,
    competitionId: string,
    sportId: string,
    onlyUpdateExisting = false,
  ): Promise<{ synced: number; errors: number }> {
    let synced = 0; let errors = 0;
    for (const fixture of fixtures) {
      try {
        const externalId = String(fixture.fixture.id);
        const status = mapFixtureStatus(fixture.fixture.status.short);
        const result = mapFixtureResult(fixture);
        const existing = await this.prisma.events.findFirst({ where: { external_id: externalId } });

        if (existing) {
          if (!existing.points_calculated) {
            await this.prisma.events.update({
              where: { id: existing.id },
              data: { status, starts_at: new Date(fixture.fixture.date), ...(result ? { result } : {}) },
            });
          }
          synced++;
        } else if (!onlyUpdateExisting) {
          const [home, away] = await Promise.all([
            this.prisma.competitors.findFirst({ where: { sport_id: sportId, external_id: String(fixture.teams.home.id) } }),
            this.prisma.competitors.findFirst({ where: { sport_id: sportId, external_id: String(fixture.teams.away.id) } }),
          ]);
          if (!home || !away) continue;
          let matchday: number | null = null;
          const m = fixture.league.round?.match(/(\d+)$/);
          if (m) matchday = parseInt(m[1], 10);

          await this.prisma.events.create({
            data: {
              id: randomUUID(), season_id: seasonId, competition_id: competitionId,
              home_competitor_id: home.id, away_competitor_id: away.id,
              starts_at: new Date(fixture.fixture.date), status, matchday,
              round: fixture.league.round, result: result ?? undefined, external_id: externalId,
            },
          });
          synced++;
        }
      } catch (e: any) { this.logger.error(`upsert football ${fixture.fixture.id}: ${e.message}`); errors++; }
    }
    return { synced, errors };
  }

  private async upsertMultiSportGames(
    games: ApiSportsGame[],
    seasonId: string,
    competitionId: string,
    sportId: string,
    sportSlug: string,
    onlyUpdateExisting = false,
  ): Promise<{ synced: number; errors: number }> {
    let synced = 0; let errors = 0;
    for (const game of games) {
      try {
        const externalId = String(game.id);
        const status = mapMultiSportStatus(game.statusShort);
        const result = status === 'FINISHED' && game.homeScore != null && game.awayScore != null
          ? { homeScore: game.homeScore, awayScore: game.awayScore }
          : null;

        const gameRound = game.round?.slice(0, 50) || undefined;
        // Extract numeric matchday from round string e.g. "Regular Season - 15" → 15
        const matchdayMatch = game.round?.match(/(\d+)$/);
        const matchday = matchdayMatch ? parseInt(matchdayMatch[1], 10) : null;

        const existing = await this.prisma.events.findFirst({ where: { external_id: externalId } });

        if (existing) {
          if (!existing.points_calculated) {
            await this.prisma.events.update({
              where: { id: existing.id },
              data: {
                status, starts_at: new Date(game.date),
                ...(result ? { result } : {}),
                ...(gameRound ? { round: gameRound } : {}),
                ...(matchday != null ? { matchday } : {}),
              },
            });
          }
          synced++;
        } else if (!onlyUpdateExisting) {
          // Auto-create competitors if they don't exist yet
          const [home, away] = await Promise.all([
            this.findOrCreateCompetitor(sportId, String(game.homeTeamId), game.homeTeamName, game.homeTeamLogo, 'TEAM'),
            this.findOrCreateCompetitor(sportId, String(game.awayTeamId), game.awayTeamName, game.awayTeamLogo, 'TEAM'),
          ]);

          await this.prisma.events.create({
            data: {
              id: randomUUID(), season_id: seasonId, competition_id: competitionId,
              home_competitor_id: home.id, away_competitor_id: away.id,
              starts_at: new Date(game.date), status,
              round: gameRound, matchday: matchday ?? undefined,
              result: result ?? undefined, external_id: externalId,
            },
          });
          synced++;
        }
      } catch (e: any) { this.logger.error(`upsert ${sportSlug} ${game.id}: ${e.message}`); errors++; }
    }
    return { synced, errors };
  }


  // ─────────────────────────────────────────────────────────────────────────
  // UTILS
  // ─────────────────────────────────────────────────────────────────────────

  private async findOrCreateCompetitor(
    sportId: string,
    externalId: string,
    name: string,
    logoUrl: string | null,
    type: 'TEAM' | 'INDIVIDUAL',
  ) {
    const existing = await this.prisma.competitors.findFirst({
      where: { sport_id: sportId, external_id: externalId },
    });
    if (existing) return existing;

    return this.prisma.competitors.create({
      data: {
        id: randomUUID(), sport_id: sportId, external_id: externalId,
        name, logo_url: logoUrl, type,
      },
    });
  }

  private groupBy<T>(arr: T[], key: (item: T) => number): Map<number, T[]> {
    const map = new Map<number, T[]>();
    for (const item of arr) {
      const k = key(item);
      const list = map.get(k) ?? [];
      list.push(item);
      map.set(k, list);
    }
    return map;
  }
}
