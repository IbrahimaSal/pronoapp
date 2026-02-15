export class Prediction {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly eventId: string,
    public readonly prediction: Record<string, any>,
    public readonly oddsSnapshot: Record<string, any> | null,
    public readonly pointsEarned: number | null,
    public readonly breakdown: Record<string, any> | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}

  static create(data: {
    id: string;
    userId: string;
    eventId: string;
    prediction: Record<string, any>;
    oddsSnapshot?: Record<string, any>;
  }): Prediction {
    const now = new Date();
    return new Prediction(
      data.id,
      data.userId,
      data.eventId,
      data.prediction,
      data.oddsSnapshot ?? null,
      null,
      null,
      now,
      now,
    );
  }

  static fromPersistence(data: {
    id: string;
    user_id: string;
    event_id: string;
    prediction: any;
    odds_snapshot: any;
    points_earned: number | null;
    breakdown: any;
    created_at: Date;
    updated_at: Date;
  }): Prediction {
    return new Prediction(
      data.id,
      data.user_id,
      data.event_id,
      data.prediction as Record<string, any>,
      data.odds_snapshot as Record<string, any> | null,
      data.points_earned,
      data.breakdown as Record<string, any> | null,
      data.created_at,
      data.updated_at,
    );
  }

  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      eventId: this.eventId,
      prediction: this.prediction,
      oddsSnapshot: this.oddsSnapshot,
      pointsEarned: this.pointsEarned,
      breakdown: this.breakdown,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
