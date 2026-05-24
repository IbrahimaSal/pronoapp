export type EventStatus = 'SCHEDULED' | 'LIVE' | 'FINISHED' | 'CANCELLED' | 'POSTPONED';

export interface FixtureScore {
  period: string;
  homeScore: number;
  awayScore: number;
}

export interface EventOdds {
  homeWin: number;
  draw?: number;
  awayWin: number;
}

export interface EventCompetitor {
  id: string;
  name: string;
  shortName: string | null;
  logoUrl: string | null;
}

export interface EventDetail {
  id: string;
  seasonId: string;
  competitionId: string;
  homeCompetitorId: string;
  awayCompetitorId: string;
  startsAt: string;
  status: EventStatus;
  matchday: number | null;
  round: string | null;
  odds: EventOdds | null;
  result: Record<string, any> | null;
  pointsCalculated: boolean;
  createdAt: string;
  updatedAt: string;
  homeCompetitor: EventCompetitor;
  awayCompetitor: EventCompetitor;
  competition: { id: string; name: string; slug: string };
  season?: { id: string; name: string } | null;
  sportSlug: string;
  leagueNames?: string[];
  homeScore?: number | null;
  awayScore?: number | null;
  scores?: FixtureScore[];
}

// Sport-specific result types
export interface FootballResult {
  homeScore: number;
  awayScore: number;
  htHome?: number;
  htAway?: number;
}

export interface BasketballResult {
  homeScore: number;
  awayScore: number;
  quarters?: number[];
  overtime?: boolean;
}

export interface TennisResult {
  winner: 'home' | 'away';
  sets: Array<{ home: number; away: number }>;
  totalSetsWon: { home: number; away: number };
}

export type EventResult = FootballResult | BasketballResult | TennisResult;
