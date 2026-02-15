import { RankingScope } from '@prisma/client';

export class Ranking {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly scope: RankingScope,
    public readonly scopeId: string | null,
    public readonly totalPoints: number,
    public readonly rank: number | null,
    public readonly predictionsCount: number,
    public readonly correctPredictions: number,
    public readonly updatedAt: Date,
  ) {}

  static fromPersistence(data: {
    id: string;
    user_id: string;
    scope: RankingScope;
    scope_id: string | null;
    total_points: number;
    rank: number | null;
    predictions_count: number;
    correct_predictions: number;
    updated_at: Date;
  }): Ranking {
    return new Ranking(
      data.id,
      data.user_id,
      data.scope,
      data.scope_id,
      data.total_points,
      data.rank,
      data.predictions_count,
      data.correct_predictions,
      data.updated_at,
    );
  }

  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      scope: this.scope,
      scopeId: this.scopeId,
      totalPoints: this.totalPoints,
      rank: this.rank,
      predictionsCount: this.predictionsCount,
      correctPredictions: this.correctPredictions,
      updatedAt: this.updatedAt,
    };
  }
}
