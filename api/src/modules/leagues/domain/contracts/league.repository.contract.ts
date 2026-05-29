import { League } from '../entities/league.entity';
import { LeagueMember } from '../entities/league-member.entity';

export interface LeagueMemberWithUser extends ReturnType<LeagueMember['toJSON']> {
  user: { id: string; username: string; avatarUrl: string | null };
}

export interface LeagueRuleView {
  ruleId: string;
  key: string;
  label: string;
  category: string;
  sportSlug: string | null;
  isEnabledGlobally: boolean;
  defaultPoints: number;
  minPoints: number;
  maxPoints: number;
  overridePoints: number | null;
  overrideIsActive: boolean | null;
  effectivePoints: number;
  effectiveIsActive: boolean;
}

export interface AvailableCompetition {
  id: string;
  name: string;
  country: string | null;
  logoUrl: string | null;
  sportSlug: string;
}

export interface LeagueCompetitionWithDetails {
  id: string;
  competitionId: string;
  competition: {
    id: string;
    name: string;
    country: string | null;
    logoUrl: string | null;
    sport: { slug: string };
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
  getMemberRole(leagueId: string, userId: string): Promise<'ADMIN' | 'MEMBER' | null>;
  getMemberCount(leagueId: string): Promise<number>;
  inviteCodeExists(code: string): Promise<boolean>;
  addCompetitions(leagueId: string, competitionIds: string[]): Promise<void>;
  removeAllCompetitions(leagueId: string): Promise<void>;
  findCompetitions(leagueId: string): Promise<LeagueCompetitionWithDetails[]>;
  findAvailableCompetitions(): Promise<AvailableCompetition[]>;
  delete(id: string): Promise<void>;
  getLeagueRules(leagueId: string): Promise<LeagueRuleView[]>;
  upsertLeagueRules(leagueId: string, rules: Array<{ ruleId: string; points: number | null; isActive: boolean | null }>): Promise<void>;
  resetLeagueRules(leagueId: string): Promise<void>;
}

export const LEAGUE_REPOSITORY = Symbol('LEAGUE_REPOSITORY');
