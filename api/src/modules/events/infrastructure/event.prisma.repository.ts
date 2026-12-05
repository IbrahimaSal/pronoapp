import { Injectable } from '@nestjs/common';
import { FixtureStatus } from '@prisma/client';
import {
  CompetitionSummary,
  EventRepositoryContract,
  FixtureWithRelations,
} from '../domain/contracts/event.repository.contract';
import { findSupersededSeasonIds } from '../domain/superseded-seasons';
import { PrismaService } from '../../../prisma/prisma.service';

const fixtureInclude = {
  competition: {
    select: {
      id: true,
      external_id: true,
      name: true,
      country: true,
      logo_url: true,
      sport: { select: { slug: true } },
    },
  },
} as const;

function mapToFixtureWithRelations(row: any): FixtureWithRelations {
  return {
    id: row.id,
    externalId: row.external_id,
    startsAt: row.scheduled_at,
    kickoffConfirmed: row.kickoff_confirmed,
    status: row.status,
    matchday: row.matchday ?? null,
    round: row.round ?? null,
    homeCompetitor: { name: row.home_name, logoUrl: row.home_logo ?? null },
    awayCompetitor: { name: row.away_name, logoUrl: row.away_logo ?? null },
    competition: {
      id: row.competition.id,
      externalId: row.competition.external_id ?? null,
      name: row.competition.name,
      country: row.competition.country ?? null,
      logoUrl: row.competition.logo_url ?? null,
    },
    sportSlug: row.competition.sport.slug.toLowerCase(),
    homeScore: row.home_score ?? null,
    awayScore: row.away_score ?? null,
    minute: row.minute ?? null,
    period: row.period ?? null,
    oddsHome: row.odds_home != null ? Number(row.odds_home) : null,
    oddsDraw: row.odds_draw != null ? Number(row.odds_draw) : null,
    oddsAway: row.odds_away != null ? Number(row.odds_away) : null,
  };
}

@Injectable()
export class EventPrismaRepository implements EventRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters?: { status?: FixtureStatus; sportSlug?: string; competitionId?: string; trackedOnly?: boolean }): Promise<FixtureWithRelations[]> {
    const now = new Date();
    const rows = await this.prisma.dsFixture.findMany({
      where: {
        ...(filters?.status === 'SCHEDULED' && {
          status: 'SCHEDULED',
          scheduled_at: { gt: now },
        }),
        ...(filters?.status === 'LIVE' && {
          OR: [
            { status: 'LIVE' },
            { status: 'SCHEDULED', scheduled_at: { lte: now, gte: new Date(now.getTime() - 4 * 3_600_000) } },
          ],
        }),
        ...(filters?.status && filters.status !== 'SCHEDULED' && filters.status !== 'LIVE' && {
          status: filters.status,
        }),
        ...(filters?.competitionId && { competition_id: filters.competitionId }),
        competition: {
          is_active: true,
          ...(filters?.trackedOnly && { is_live_tracked: true }),
          ...(filters?.sportSlug && { sport: { slug: filters.sportSlug.toUpperCase() as any } }),
        },
      },
      include: fixtureInclude,
      orderBy: [{ matchday: 'asc' }, { scheduled_at: 'asc' }],
    });
    return rows.map(mapToFixtureWithRelations);
  }

  async findResults(filters?: { sportSlug?: string; limit?: number; skip?: number; competitionId?: string; trackedOnly?: boolean }): Promise<FixtureWithRelations[]> {
    const take = filters?.limit ?? 50;
    const rows = await this.prisma.dsFixture.findMany({
      where: {
        status: 'FINISHED',
        ...(filters?.competitionId && { competition_id: filters.competitionId }),
        competition: {
          is_active: true,
          ...(!filters?.competitionId && filters?.trackedOnly && { is_live_tracked: true }),
          ...(!filters?.competitionId && filters?.sportSlug && { sport: { slug: filters.sportSlug.toUpperCase() as any } }),
        },
      },
      include: fixtureInclude,
      orderBy: [{ matchday: 'desc' }, { scheduled_at: 'desc' }, { id: 'asc' }],
      take,
      skip: filters?.skip ?? 0,
    });
    return rows.map(mapToFixtureWithRelations);
  }

  async findUpcoming(limit = 50): Promise<FixtureWithRelations[]> {
    const rows = await this.prisma.dsFixture.findMany({
      where: {
        status: 'SCHEDULED',
        scheduled_at: { gt: new Date() },
        competition: { is_active: true, is_live_tracked: true },
      },
      include: fixtureInclude,
      orderBy: { scheduled_at: 'asc' },
      take: limit,
    });
    return rows.map(mapToFixtureWithRelations);
  }

  async findById(id: string): Promise<FixtureWithRelations | null> {
    const row = await this.prisma.dsFixture.findUnique({
      where: { id },
      include: fixtureInclude,
    });
    return row ? mapToFixtureWithRelations(row) : null;
  }

  async findByExternalId(externalId: string): Promise<FixtureWithRelations | null> {
    const row = await this.prisma.dsFixture.findFirst({
      where: { external_id: externalId },
      include: fixtureInclude,
    });
    return row ? mapToFixtureWithRelations(row) : null;
  }

  async findUpcomingByCompetitions(competitionIds: string[], limit = 20): Promise<FixtureWithRelations[]> {
    if (competitionIds.length === 0) return [];
    const threeHoursAgo = new Date(Date.now() - 3 * 3600 * 1000);
    const now = new Date();
    const rows = await this.prisma.dsFixture.findMany({
      where: {
        competition_id: { in: competitionIds },
        OR: [
          { status: 'LIVE',      scheduled_at: { gt: threeHoursAgo } },
          { status: 'SCHEDULED', scheduled_at: { gt: now } },
        ],
      },
      include: fixtureInclude,
      orderBy: { scheduled_at: 'asc' },
      take: limit,
    });
    return rows.map(mapToFixtureWithRelations);
  }

  async findTrackedCompetitions(sportSlug?: string): Promise<CompetitionSummary[]> {
    const competitions = await this.prisma.dsCompetition.findMany({
      where: {
        is_active: true,
        is_live_tracked: true,
        ...(sportSlug ? { sport: { slug: sportSlug.toUpperCase() as any } } : {}),
      },
      include: {
        sport: { select: { slug: true } },
        _count: {
          select: {
            fixtures: { where: { status: 'FINISHED' } },
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    const fixtureCounts = await this.prisma.dsFixture.groupBy({
      by: ['competition_id'],
      where: { competition_id: { in: competitions.map((c) => c.id) } },
      _count: { _all: true },
    });
    const countById = new Map(fixtureCounts.map((r) => [r.competition_id, r._count._all]));
    const superseded = findSupersededSeasonIds(
      competitions.map((c) => ({
        id: c.id,
        externalId: c.external_id,
        sportSlug: c.sport.slug,
        seasonYear: c.season_year,
        fixtureCount: countById.get(c.id) ?? 0,
      })),
    );

    const now = new Date();
    return Promise.all(
      competitions.filter((c) => !superseded.has(c.id)).map(async (c) => {
        const scheduledCount = await this.prisma.dsFixture.count({
          where: { competition_id: c.id, status: 'SCHEDULED', scheduled_at: { gt: now } },
        });
        return {
          id: c.id,
          externalId: c.external_id,
          name: c.name,
          country: c.country ?? null,
          logoUrl: c.logo_url ?? null,
          sportSlug: c.sport.slug.toLowerCase(),
          finishedCount: c._count.fixtures,
          scheduledCount,
        };
      }),
    );
  }

  async markPointsCalculated(_id: string): Promise<void> {
    // No-op: scoring state tracked via predictions.points_earned
  }
}
