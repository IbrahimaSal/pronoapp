export interface Sport {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  createdAt: string;
}

export interface Competition {
  id: string;
  sportId: string;
  name: string;
  slug: string;
  country: string | null;
  logoUrl: string | null;
  type: 'LEAGUE' | 'TOURNAMENT' | 'EVENT_CARD';
  isActive: boolean;
  createdAt: string;
}

export interface Season {
  id: string;
  competitionId: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  createdAt: string;
}

export interface Competitor {
  id: string;
  sportId: string;
  name: string;
  shortName: string | null;
  logoUrl: string | null;
  type: 'TEAM' | 'INDIVIDUAL';
  externalId: string | null;
  createdAt: string;
}
