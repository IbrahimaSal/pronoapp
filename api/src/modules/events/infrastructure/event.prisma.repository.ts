import { Injectable } from '@nestjs/common';
import { EventStatus } from '@prisma/client';
import {
  EventRepositoryContract,
  EventWithRelations,
} from '../domain/contracts/event.repository.contract';
import { Event } from '../domain/entities/event.entity';
import { PrismaService } from '../../../prisma/prisma.service';

const eventInclude = {
  home_competitor: { select: { id: true, name: true, short_name: true, logo_url: true } },
  away_competitor: { select: { id: true, name: true, short_name: true, logo_url: true } },
  season: {
    select: {
      id: true,
      name: true,
      competition: {
        select: {
          id: true,
          name: true,
          slug: true,
          sport: { select: { slug: true } },
        },
      },
    },
  },
} as const;

function mapToEventWithRelations(row: any): EventWithRelations {
  return {
    event: Event.fromPersistence(row),
    homeCompetitor: {
      id: row.home_competitor.id,
      name: row.home_competitor.name,
      shortName: row.home_competitor.short_name,
      logoUrl: row.home_competitor.logo_url,
    },
    awayCompetitor: {
      id: row.away_competitor.id,
      name: row.away_competitor.name,
      shortName: row.away_competitor.short_name,
      logoUrl: row.away_competitor.logo_url,
    },
    competition: {
      id: row.season.competition.id,
      name: row.season.competition.name,
      slug: row.season.competition.slug,
    },
    season: {
      id: row.season.id,
      name: row.season.name,
    },
    sportSlug: row.season.competition.sport.slug,
  };
}

@Injectable()
export class EventPrismaRepository implements EventRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters?: { seasonId?: string; status?: EventStatus; sportSlug?: string; fromDate?: Date }): Promise<EventWithRelations[]> {
    const rows = await this.prisma.events.findMany({
      where: {
        ...(filters?.seasonId && { season_id: filters.seasonId }),
        ...(filters?.status && { status: filters.status }),
        ...(filters?.fromDate && { starts_at: { gt: filters.fromDate } }),
        ...(filters?.sportSlug && {
          season: { competition: { sport: { slug: filters.sportSlug } } },
        }),
      },
      include: eventInclude,
      orderBy: { starts_at: 'asc' },
    });
    return rows.map(mapToEventWithRelations);
  }

  async findResults(filters?: { sportSlug?: string; limit?: number }): Promise<EventWithRelations[]> {
    const rows = await this.prisma.events.findMany({
      where: {
        status: 'FINISHED',
        ...(filters?.sportSlug && {
          season: { competition: { sport: { slug: filters.sportSlug } } },
        }),
      },
      include: eventInclude,
      orderBy: { starts_at: 'desc' },
      take: filters?.limit ?? 20,
    });
    return rows.map(mapToEventWithRelations);
  }

  async findUpcoming(limit = 20): Promise<EventWithRelations[]> {
    const rows = await this.prisma.events.findMany({
      where: {
        status: 'SCHEDULED',
        starts_at: { gt: new Date() },
      },
      include: eventInclude,
      orderBy: { starts_at: 'asc' },
      take: limit,
    });
    return rows.map(mapToEventWithRelations);
  }

  async findById(id: string): Promise<EventWithRelations | null> {
    const row = await this.prisma.events.findUnique({
      where: { id },
      include: eventInclude,
    });
    return row ? mapToEventWithRelations(row) : null;
  }

  async findUpcomingBySeasons(seasonIds: string[], limit = 20): Promise<EventWithRelations[]> {
    if (seasonIds.length === 0) return [];
    const threeHoursAgo = new Date(Date.now() - 3 * 3600 * 1000);
    const rows = await this.prisma.events.findMany({
      where: {
        status: { in: ['SCHEDULED', 'LIVE'] },
        starts_at: { gt: threeHoursAgo },
        season_id: { in: seasonIds },
      },
      include: eventInclude,
      orderBy: { starts_at: 'asc' },
      take: limit,
    });
    return rows.map(mapToEventWithRelations);
  }

  async findRawById(id: string): Promise<Event | null> {
    const row = await this.prisma.events.findUnique({ where: { id } });
    return row ? Event.fromPersistence(row) : null;
  }

  async create(event: Event): Promise<Event> {
    const created = await this.prisma.events.create({
      data: {
        id: event.id,
        season_id: event.seasonId,
        competition_id: event.competitionId,
        home_competitor_id: event.homeCompetitorId,
        away_competitor_id: event.awayCompetitorId,
        starts_at: event.startsAt,
        status: event.status,
        matchday: event.matchday,
        round: event.round,
        odds: event.odds ?? undefined,
        external_id: event.externalId,
      },
    });
    return Event.fromPersistence(created);
  }

  async updateResult(id: string, result: Record<string, any>, status: EventStatus): Promise<Event> {
    const updated = await this.prisma.events.update({
      where: { id },
      data: { result, status },
    });
    return Event.fromPersistence(updated);
  }

  async findByExternalId(externalId: string): Promise<EventWithRelations | null> {
    const row = await this.prisma.events.findFirst({
      where: { external_id: externalId },
      include: eventInclude,
    });
    return row ? mapToEventWithRelations(row) : null;
  }

  async updateStatus(id: string, status: EventStatus): Promise<void> {
    await this.prisma.events.update({
      where: { id },
      data: { status },
    });
  }

  async markPointsCalculated(id: string): Promise<void> {
    await this.prisma.events.update({
      where: { id },
      data: { points_calculated: true },
    });
  }
}
