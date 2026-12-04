export type BadgeRarity = 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
export type RankingScope = 'COMPETITION' | 'SPORT' | 'GLOBAL';

export interface Badge {
  id: string;
  name: string;
  description: string;
  iconUrl: string | null;
  sportId: string | null;
  condition: Record<string, any>;
  rarity: BadgeRarity;
  createdAt: string;
}

export interface UserBadge extends Badge {
  unlockedAt: string;
}

export interface Ranking {
  id: string;
  userId: string;
  scope: RankingScope;
  scopeId: string | null;
  totalPoints: number;
  rank: number | null;
  predictionsCount: number;
  correctPredictions: number;
  updatedAt: string;
}

export interface LeaderboardEntry extends Ranking {
  user: {
    id: string;
    username: string;
    avatarUrl: string | null;
    level: number;
  };
}

export interface UserLevel {
  level: number;
  xp: number;
  nextLevelXp: number;
}
