export type LeagueType = 'PUBLIC' | 'PRIVATE';
export type LeagueRole = 'ADMIN' | 'MEMBER';

export interface LeagueSeason {
  id: string;
  seasonId: string;
  season: {
    id: string;
    name: string;
    startDate: string;
    endDate: string;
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
  seasons?: LeagueSeason[];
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
