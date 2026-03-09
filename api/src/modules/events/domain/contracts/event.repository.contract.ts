import { EventStatus } from '@prisma/client';
import { Event } from '../entities/event.entity';

export interface EventWithRelations {
  event: Event;
  homeCompetitor: { id: string; name: string; shortName: string | null; logoUrl: string | null };
  awayCompetitor: { id: string; name: string; shortName: string | null; logoUrl: string | null };
  competition: { id: string; name: string; slug: string };
  season: { id: string; name: string };
  sportSlug: string;
}

export interface EventRepositoryContract {
  findAll(filters?: { seasonId?: string; status?: EventStatus; sportSlug?: string; fromDate?: Date }): Promise<EventWithRelations[]>;
  findUpcoming(limit?: number): Promise<EventWithRelations[]>;
  findResults(filters?: { sportSlug?: string; limit?: number }): Promise<EventWithRelations[]>;
  findById(id: string): Promise<EventWithRelations | null>;
  findByExternalId(externalId: string): Promise<EventWithRelations | null>;
  findRawById(id: string): Promise<Event | null>;
  findUpcomingBySeasons(seasonIds: string[], limit?: number): Promise<EventWithRelations[]>;
  create(event: Event): Promise<Event>;
  updateResult(id: string, result: Record<string, any>, status: EventStatus): Promise<Event>;
  updateStatus(id: string, status: EventStatus): Promise<void>;
  markPointsCalculated(id: string): Promise<void>;
}

export const EVENT_REPOSITORY = Symbol('EVENT_REPOSITORY');
