export type LeagueType = 'PUBLIC' | 'PRIVATE';
export type LeagueRole = 'ADMIN' | 'MEMBER';

export interface AvailableCompetition {
  id: string;
  name: string;
  country: string | null;
  logoUrl: string | null;
  sportSlug: string;
}

export interface LeagueCompetition {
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

export interface League {
  id: string;
  name: string;
  description: string | null;
  avatarUrl: string | null;
  type: LeagueType;
  creatorId: string;
  inviteCode: string | null;
  maxMembers: number | null;
  settings: Record<string, any>;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  competitions?: LeagueCompetition[];
}

export interface LeagueMember {
  id: string;
  leagueId: string;
  userId: string;
  role: LeagueRole;
  totalPoints: number;
  rank: number | null;
  joinedAt: string;
  user: {
    id: string;
    username: string;
    avatarUrl: string | null;
  };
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

export interface LeagueRuleOverride {
  ruleId: string;
  points?: number | null;
  isActive?: boolean | null;
}

export type ScoringPreset = 'STANDARD' | 'COMPETITIF' | 'FUN' | 'CUSTOM';
