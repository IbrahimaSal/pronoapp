import { FixtureStatus } from '@prisma/client';

export interface FixtureScore {
  period: string;
  homeScore: number;
  awayScore: number;
}

export interface FixtureWithRelations {
  id: string;
  externalId: string;
  startsAt: Date;
  status: FixtureStatus;
  matchday: number | null;
  round: string | null;
  homeCompetitor: { name: string; logoUrl: string | null };
  awayCompetitor: { name: string; logoUrl: string | null };
  competition: { id: string; name: string; country: string | null; logoUrl: string | null };
  sportSlug: string;
  homeScore: number | null;
  awayScore: number | null;
  period: string | null;
  scores: FixtureScore[];
}

export interface CompetitionSummary {
  id: string;
  name: string;
  country: string | null;
  logoUrl: string | null;
  sportSlug: string;
  finishedCount: number;
  scheduledCount: number;
}

export interface FixtureDetailEvent {
  id: string;
  type: string;
  minute: number | null;
  player: string | null;
  teamSide: string | null;
  detail: string | null;
}

export interface FixtureStat {
  key: string;
  homeValue: string;
  awayValue: string;
}

export interface FixtureDetails {
  events: FixtureDetailEvent[];
  stats: FixtureStat[];
  lineups: any | null;
  playerStats: any | null;
  enrichedAt: Date | null;
  scores: FixtureScore[];
}

export interface EventRepositoryContract {
  findAll(filters?: { status?: FixtureStatus; sportSlug?: string; competitionId?: string; trackedOnly?: boolean }): Promise<FixtureWithRelations[]>;
  findUpcoming(limit?: number): Promise<FixtureWithRelations[]>;
  findResults(filters?: { sportSlug?: string; limit?: number; skip?: number; competitionId?: string; trackedOnly?: boolean }): Promise<FixtureWithRelations[]>;
  findById(id: string): Promise<FixtureWithRelations | null>;
  findByExternalId(externalId: string): Promise<FixtureWithRelations | null>;
  findUpcomingByCompetitions(competitionIds: string[], limit?: number): Promise<FixtureWithRelations[]>;
  findTrackedCompetitions(sportSlug?: string): Promise<CompetitionSummary[]>;
  findDetails(id: string): Promise<FixtureDetails | null>;
  markPointsCalculated(id: string): Promise<void>;
}

export const EVENT_REPOSITORY = Symbol('EVENT_REPOSITORY');
