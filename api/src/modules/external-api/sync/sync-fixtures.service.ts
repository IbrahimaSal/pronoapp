import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { ApiFootballService } from '../api-football.service';
import {
  SLUG_TO_LEAGUE_ID,
  LEAGUE_MAPPING,
  mapFixtureStatus,
  mapFixtureResult,
  ApiFootballFixture,
} from '../mappers/api-football.mapper';
import { randomUUID } from 'crypto';

@Injectable()
export class SyncFixturesService {
  private readonly logger = new Logger(SyncFixturesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly apiFootball: ApiFootballService,
  ) {}

  async syncAllFixtures(): Promise<{ synced: number; errors: number }> {
    let totalSynced = 0;
    let totalErrors = 0;

    const footballSport = await this.prisma.sports.findUnique({
      where: { slug: 'football' },
    });

    if (!footballSport) {
      this.logger.error('Football sport not found in DB.');
      return { synced: 0, errors: 1 };
    }

    const competitions = await this.prisma.competitions.findMany({
      where: {
        sport_id: footballSport.id,
        slug: { in: Object.keys(SLUG_TO_LEAGUE_ID) },
      },
      include: {
        seasons: {
          where: { is_active: true },
          take: 1,
          orderBy: { start_date: 'desc' },
        },
      },
    });

    for (const competition of competitions) {
      const leagueId = SLUG_TO_LEAGUE_ID[competition.slug];
      if (!leagueId) continue;

      const activeSeason = competition.seasons[0];
      if (!activeSeason) {
        this.logger.warn(`No active season for ${competition.slug}`);
        continue;
      }

      const parsedYear = parseInt(activeSeason.name.split('-')[0], 10);

      try {
        // Try parsed year first, fallback to year-1 if no results
        let fixtures = await this.apiFootball.getFixtures(leagueId, parsedYear);
        if (!fixtures || fixtures.length === 0) {
          this.logger.log(`No fixtures for season ${parsedYear}, trying ${parsedYear - 1}...`);
          fixtures = await this.apiFootball.getFixtures(leagueId, parsedYear - 1);
        }
        if (!fixtures || fixtures.length === 0) {
          this.logger.warn(`No fixtures returned for ${competition.slug}`);
          continue;
        }

        const result = await this.upsertFixtures(fixtures, activeSeason.id, competition.id, footballSport.id);
        totalSynced += result.synced;
        totalErrors += result.errors;

        this.logger.log(`Synced ${result.synced} fixtures for ${competition.slug}`);
      } catch (error) {
        this.logger.error(`Error syncing fixtures for ${competition.slug}`, error?.message || error);
        totalErrors++;
      }
    }

    return { synced: totalSynced, errors: totalErrors };
  }

  async syncLiveAndTodayResults(): Promise<{ synced: number; errors: number }> {
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const fixtures = await this.apiFootball.getFixturesByDate(today);
    if (!fixtures || fixtures.length === 0) {
      this.logger.log('No fixtures found for today.');
      return { synced: 0, errors: 0 };
    }

    // Filter to only our tracked leagues
    const trackedLeagueIds = new Set(Object.keys(LEAGUE_MAPPING).map(Number));
    const relevantFixtures = fixtures.filter((f) => trackedLeagueIds.has(f.league.id));

    if (relevantFixtures.length === 0) {
      return { synced: 0, errors: 0 };
    }

    const footballSport = await this.prisma.sports.findUnique({
      where: { slug: 'football' },
    });
    if (!footballSport) return { synced: 0, errors: 1 };

    let totalSynced = 0;
    let totalErrors = 0;

    // Group by league
    const byLeague = new Map<number, ApiFootballFixture[]>();
    for (const fixture of relevantFixtures) {
      const list = byLeague.get(fixture.league.id) || [];
      list.push(fixture);
      byLeague.set(fixture.league.id, list);
    }

    for (const [leagueId, leagueFixtures] of byLeague) {
      const compSlug = LEAGUE_MAPPING[leagueId];
      if (!compSlug) continue;

      const competition = await this.prisma.competitions.findUnique({
        where: { slug: compSlug },
        include: {
          seasons: {
            where: { is_active: true },
            take: 1,
            orderBy: { start_date: 'desc' },
          },
        },
      });

      if (!competition || !competition.seasons[0]) continue;

      const result = await this.upsertFixtures(
        leagueFixtures,
        competition.seasons[0].id,
        competition.id,
        footballSport.id,
      );
      totalSynced += result.synced;
      totalErrors += result.errors;
    }

    this.logger.log(`Live/today sync: ${totalSynced} fixtures updated`);
    return { synced: totalSynced, errors: totalErrors };
  }

  private async upsertFixtures(
    fixtures: ApiFootballFixture[],
    seasonId: string,
    competitionId: string,
    sportId: string,
  ): Promise<{ synced: number; errors: number }> {
    let synced = 0;
    let errors = 0;

    for (const fixture of fixtures) {
      try {
        const externalId = String(fixture.fixture.id);
        const status = mapFixtureStatus(fixture.fixture.status.short);
        const result = mapFixtureResult(fixture);

        // Parse round for matchday (e.g., "Regular Season - 22" → 22)
        let matchday: number | null = null;
        const roundMatch = fixture.league.round.match(/(\d+)$/);
        if (roundMatch) {
          matchday = parseInt(roundMatch[1], 10);
        }

        // Find competitor IDs by external_id
        const [homeCompetitor, awayCompetitor] = await Promise.all([
          this.prisma.competitors.findFirst({
            where: { sport_id: sportId, external_id: String(fixture.teams.home.id) },
          }),
          this.prisma.competitors.findFirst({
            where: { sport_id: sportId, external_id: String(fixture.teams.away.id) },
          }),
        ]);

        if (!homeCompetitor || !awayCompetitor) {
          // Teams not yet synced, skip
          continue;
        }

        // Upsert the event
        const existing = await this.prisma.events.findFirst({
          where: { external_id: externalId },
        });

        if (existing) {
          // Only update status/result, don't overwrite manual changes if points already calculated
          if (!existing.points_calculated) {
            await this.prisma.events.update({
              where: { id: existing.id },
              data: {
                status,
                starts_at: new Date(fixture.fixture.date),
                matchday,
                round: fixture.league.round,
                ...(result ? { result } : {}),
              },
            });
          }
        } else {
          await this.prisma.events.create({
            data: {
              id: randomUUID(),
              season_id: seasonId,
              competition_id: competitionId,
              home_competitor_id: homeCompetitor.id,
              away_competitor_id: awayCompetitor.id,
              starts_at: new Date(fixture.fixture.date),
              status,
              matchday,
              round: fixture.league.round,
              result: result ?? undefined,
              external_id: externalId,
            },
          });
        }

        synced++;
      } catch (error) {
        this.logger.error(`Error upserting fixture ${fixture.fixture.id}`, error?.message || error);
        errors++;
      }
    }

    return { synced, errors };
  }
}
