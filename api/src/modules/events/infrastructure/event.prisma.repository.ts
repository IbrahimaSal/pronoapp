import { Injectable } from '@nestjs/common';
import { FixtureStatus } from '@prisma/client';
import {
  CompetitionSummary,
  EventRepositoryContract,
  FixtureDetails,
  FixtureWithRelations,
} from '../domain/contracts/event.repository.contract';
import { PrismaService } from '../../../prisma/prisma.service';

const fixtureInclude = {
  competition: {
    select: {
      id: true,
      name: true,
      country: true,
      logo_url: true,
      sport: { select: { slug: true } },
    },
  },
  scores: {
    select: { period: true, home_score: true, away_score: true },
    orderBy: { period: 'asc' },
  },
} as const;

function mapToFixtureWithRelations(row: any): FixtureWithRelations {
  return {
    id: row.id,
    externalId: row.external_id,
    startsAt: row.scheduled_at,
    status: row.status,
    matchday: row.matchday ?? null,
    round: row.round ?? null,
    homeCompetitor: { name: row.home_name, logoUrl: row.home_logo ?? null },
    awayCompetitor: { name: row.away_name, logoUrl: row.away_logo ?? null },
    competition: {
      id: row.competition.id,
      name: row.competition.name,
      country: row.competition.country ?? null,
      logoUrl: row.competition.logo_url ?? null,
    },
    sportSlug: row.competition.sport.slug.toLowerCase(),
    homeScore: row.home_score ?? null,
    awayScore: row.away_score ?? null,
    period: row.period ?? null,
    scores: (row.scores ?? []).map((s: any) => ({
      period: s.period,
      homeScore: s.home_score,
      awayScore: s.away_score,
    })),
  };
}

@Injectable()
export class EventPrismaRepository implements EventRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters?: { status?: FixtureStatus; sportSlug?: string; competitionId?: string; trackedOnly?: boolean }): Promise<FixtureWithRelations[]> {
    const rows = await this.prisma.dsFixture.findMany({
      where: {
        ...(filters?.status && { status: filters.status }),
        ...(filters?.status === 'SCHEDULED' && { scheduled_at: { gt: new Date() } }),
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

    const now = new Date();
    return Promise.all(
      competitions.map(async (c) => {
        const scheduledCount = await this.prisma.dsFixture.count({
          where: { competition_id: c.id, status: 'SCHEDULED', scheduled_at: { gt: now } },
        });
        return {
          id: c.id,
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

  async findDetails(id: string): Promise<FixtureDetails | null> {
    const fixture = await this.prisma.dsFixture.findUnique({
      where: { id },
      select: {
        enriched_at: true,
        events_json: true,
        stats_json: true,
        lineups_json: true,
        scores: { select: { period: true, home_score: true, away_score: true }, orderBy: { period: 'asc' } },
      },
    });
    if (!fixture) return null;
    const eventsData = fixture.events_json as any;
    const statsData = fixture.stats_json as any;
    return {
      events: (eventsData?.events ?? []).map((e: any, i: number) => ({
        id: `${id}-evt-${i}`,
        type: e.type,
        minute: e.minute ?? null,
        player: e.player ?? null,
        teamSide: e.teamSide ?? null,
        detail: e.detail ?? null,
        setNumber: e.setNumber ?? null,
        gameNumber: e.gameNumber ?? null,
        winnerSide: e.winnerSide ?? null,
        isBreak: e.isBreak ?? false,
        setScore: e.setScore ?? null,
      })),
      stats: statsData?.stats ?? [],
      lineups: fixture.lineups_json ?? null,
      playerStats: statsData?.players ?? null,
      enrichedAt: fixture.enriched_at ?? null,
      scores: (fixture.scores ?? []).map((s) => ({
        period: s.period,
        homeScore: s.home_score,
        awayScore: s.away_score,
      })),
    };
  }

  async markPointsCalculated(id: string): Promise<void> {
    // DsFixture doesn't store points_calculated — scoring state is tracked
    // via predictions.points_earned (not null = scored)
    // No-op: kept for interface compatibility
  }
}
