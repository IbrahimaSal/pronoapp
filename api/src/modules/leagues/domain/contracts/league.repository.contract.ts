import { League } from '../entities/league.entity';
import { LeagueMember } from '../entities/league-member.entity';

export interface LeagueMemberWithUser extends ReturnType<LeagueMember['toJSON']> {
  user: { id: string; username: string; avatarUrl: string | null };
}

export interface LeagueSeasonWithDetails {
  id: string;
  seasonId: string;
  season: {
    id: string;
    name: string;
    startDate: Date;
    endDate: Date;
    isActive: boolean;
    competition: {
      id: string;
      name: string;
      slug: string;
      logoUrl: string | null;
      sport: { id: string; name: string; slug: string; icon: string | null };
    };
  };
}

export interface LeagueRepositoryContract {
  create(league: League): Promise<League>;
  findById(id: string): Promise<League | null>;
  findByInviteCode(code: string): Promise<League | null>;
  findByUserId(userId: string): Promise<League[]>;
  addMember(data: { id: string; leagueId: string; userId: string; role: 'ADMIN' | 'MEMBER' }): Promise<LeagueMember>;
  removeMember(leagueId: string, userId: string): Promise<void>;
  findMembers(leagueId: string): Promise<LeagueMemberWithUser[]>;
  isMember(leagueId: string, userId: string): Promise<boolean>;
  getMemberCount(leagueId: string): Promise<number>;
  inviteCodeExists(code: string): Promise<boolean>;
  addSeasons(leagueId: string, seasonIds: string[]): Promise<void>;
  removeAllSeasons(leagueId: string): Promise<void>;
  findSeasons(leagueId: string): Promise<LeagueSeasonWithDetails[]>;
  delete(id: string): Promise<void>;
}

export const LEAGUE_REPOSITORY = Symbol('LEAGUE_REPOSITORY');
