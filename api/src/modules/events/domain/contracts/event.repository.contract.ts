import { FixtureStatus } from '@prisma/client';

export interface FixtureWithRelations {
  id: string;
  externalId: string;
  startsAt: Date;
  kickoffConfirmed: boolean;
  status: FixtureStatus;
  matchday: number | null;
  round: string | null;
  homeCompetitor: { name: string; logoUrl: string | null };
  awayCompetitor: { name: string; logoUrl: string | null };
  competition: { id: string; externalId: string | null; name: string; country: string | null; logoUrl: string | null };
  sportSlug: string;
  homeScore: number | null;
  awayScore: number | null;
  minute: number | null;
  period: string | null;
  oddsHome: number | null;
  oddsDraw: number | null;
  oddsAway: number | null;
}

export interface CompetitionSummary {
  id: string;
  externalId: string;
  name: string;
  country: string | null;
  logoUrl: string | null;
  sportSlug: string;
  finishedCount: number;
  scheduledCount: number;
}

export interface EventRepositoryContract {
  findAll(filters?: { status?: FixtureStatus; sportSlug?: string; competitionId?: string; trackedOnly?: boolean }): Promise<FixtureWithRelations[]>;
  findUpcoming(limit?: number): Promise<FixtureWithRelations[]>;
  findResults(filters?: { sportSlug?: string; limit?: number; skip?: number; competitionId?: string; trackedOnly?: boolean }): Promise<FixtureWithRelations[]>;
  findById(id: string): Promise<FixtureWithRelations | null>;
  findByExternalId(externalId: string): Promise<FixtureWithRelations | null>;
  findUpcomingByCompetitions(competitionIds: string[], limit?: number): Promise<FixtureWithRelations[]>;
  findTrackedCompetitions(sportSlug?: string): Promise<CompetitionSummary[]>;
  markPointsCalculated(id: string): Promise<void>;
}

export const EVENT_REPOSITORY = Symbol('EVENT_REPOSITORY');
