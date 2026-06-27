import { LeagueRole } from '@prisma/client';

export class LeagueMember {
  constructor(
    public readonly id: string,
    public readonly leagueId: string,
    public readonly userId: string,
    public readonly role: LeagueRole,
    public readonly totalPoints: number,
    public readonly rank: number | null,
    public readonly joinedAt: Date,
  ) {}

  static fromPersistence(data: {
    id: string;
    league_id: string;
    user_id: string;
    role: LeagueRole;
    total_points: number;
    rank: number | null;
    joined_at: Date;
  }): LeagueMember {
    return new LeagueMember(
      data.id,
      data.league_id,
      data.user_id,
      data.role,
      data.total_points,
      data.rank,
      data.joined_at,
    );
  }

  toJSON() {
    return {
      id: this.id,
      leagueId: this.leagueId,
      userId: this.userId,
      role: this.role,
      totalPoints: this.totalPoints,
      rank: this.rank,
      joinedAt: this.joinedAt,
    };
  }
}
