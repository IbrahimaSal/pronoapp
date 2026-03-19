import { FixtureStatus } from '@prisma/client';

export class Event {
  constructor(
    public readonly id: string,
    public readonly seasonId: string,
    public readonly competitionId: string,
    public readonly homeCompetitorId: string,
    public readonly awayCompetitorId: string,
    public readonly startsAt: Date,
    public readonly status: FixtureStatus,
    public readonly matchday: number | null,
    public readonly round: string | null,
    public readonly odds: Record<string, any> | null,
    public readonly result: Record<string, any> | null,
    public readonly pointsCalculated: boolean,
    public readonly externalId: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}

  static create(data: {
    id: string;
    seasonId: string;
    competitionId: string;
    homeCompetitorId: string;
    awayCompetitorId: string;
    startsAt: Date;
    matchday?: number;
    round?: string;
    odds?: Record<string, any>;
    externalId?: string;
  }): Event {
    const now = new Date();
    return new Event(
      data.id,
      data.seasonId,
      data.competitionId,
      data.homeCompetitorId,
      data.awayCompetitorId,
      data.startsAt,
      'SCHEDULED',
      data.matchday ?? null,
      data.round ?? null,
      data.odds ?? null,
      null,
      false,
      data.externalId ?? null,
      now,
      now,
    );
  }

  static fromPersistence(data: {
    id: string;
    season_id: string;
    competition_id: string;
    home_competitor_id: string;
    away_competitor_id: string;
    starts_at: Date;
    status: FixtureStatus;
    matchday: number | null;
    round: string | null;
    odds: any;
    result: any;
    points_calculated: boolean;
    external_id: string | null;
    created_at: Date;
    updated_at: Date;
  }): Event {
    return new Event(
      data.id,
      data.season_id,
      data.competition_id,
      data.home_competitor_id,
      data.away_competitor_id,
      data.starts_at,
      data.status,
      data.matchday,
      data.round,
      data.odds as Record<string, any> | null,
      data.result as Record<string, any> | null,
      data.points_calculated,
      data.external_id,
      data.created_at,
      data.updated_at,
    );
  }

  isScheduled(): boolean {
    return this.status === 'SCHEDULED';
  }

  hasStarted(): boolean {
    return new Date() >= this.startsAt;
  }

  toJSON() {
    return {
      id: this.id,
      seasonId: this.seasonId,
      competitionId: this.competitionId,
      homeCompetitorId: this.homeCompetitorId,
      awayCompetitorId: this.awayCompetitorId,
      startsAt: this.startsAt,
      status: this.status,
      matchday: this.matchday,
      round: this.round,
      odds: this.odds,
      result: this.result,
      pointsCalculated: this.pointsCalculated,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
