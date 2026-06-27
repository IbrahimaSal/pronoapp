export class Prediction {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly fixtureId: string,
    public readonly leagueId: string | null,
    public readonly prediction: Record<string, any>,
    public readonly oddsSnapshot: Record<string, any> | null,
    public readonly oddsHome: number | null,
    public readonly oddsDraw: number | null,
    public readonly oddsAway: number | null,
    public readonly oddsMultiplier: number | null,
    public readonly submittedAt: Date | null,
    public readonly pointsEarned: number | null,
    public readonly pointsLive: number | null,
    public readonly breakdown: Record<string, any> | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}

  static create(data: {
    id: string;
    userId: string;
    fixtureId: string;
    leagueId?: string;
    prediction: Record<string, any>;
    oddsSnapshot?: Record<string, any>;
    oddsHome?: number | null;
    oddsDraw?: number | null;
    oddsAway?: number | null;
    oddsMultiplier?: number | null;
    submittedAt?: Date | null;
  }): Prediction {
    const now = new Date();
    return new Prediction(
      data.id,
      data.userId,
      data.fixtureId,
      data.leagueId ?? null,
      data.prediction,
      data.oddsSnapshot ?? null,
      data.oddsHome ?? null,
      data.oddsDraw ?? null,
      data.oddsAway ?? null,
      data.oddsMultiplier ?? null,
      data.submittedAt ?? now,
      null,
      null,
      null,
      now,
      now,
    );
  }

  static fromPersistence(data: {
    id: string;
    user_id: string;
    fixture_id: string;
    league_id: string | null;
    prediction: any;
    odds_snapshot: any;
    odds_home: any;
    odds_draw: any;
    odds_away: any;
    odds_multiplier: any;
    submitted_at: Date | null;
    points_earned: number | null;
    points_live: number | null;
    breakdown: any;
    created_at: Date;
    updated_at: Date;
  }): Prediction {
    return new Prediction(
      data.id,
      data.user_id,
      data.fixture_id,
      data.league_id,
      data.prediction as Record<string, any>,
      data.odds_snapshot as Record<string, any> | null,
      data.odds_home != null ? Number(data.odds_home) : null,
      data.odds_draw != null ? Number(data.odds_draw) : null,
      data.odds_away != null ? Number(data.odds_away) : null,
      data.odds_multiplier != null ? Number(data.odds_multiplier) : null,
      data.submitted_at,
      data.points_earned,
      data.points_live ?? null,
      data.breakdown as Record<string, any> | null,
      data.created_at,
      data.updated_at,
    );
  }

  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      fixtureId: this.fixtureId,
      leagueId: this.leagueId,
      prediction: this.prediction,
      oddsHome: this.oddsHome,
      oddsDraw: this.oddsDraw,
      oddsAway: this.oddsAway,
      oddsMultiplier: this.oddsMultiplier,
      submittedAt: this.submittedAt,
      pointsEarned: this.pointsEarned,
      pointsLive: this.pointsLive,
      breakdown: this.breakdown,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
