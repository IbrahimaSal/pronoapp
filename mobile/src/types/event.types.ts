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
  startsAt: string;
  status: EventStatus;
  matchday: number | null;
  round: string | null;
  homeCompetitor: EventCompetitor;
  awayCompetitor: EventCompetitor;
  competition: { id: string; name: string; slug: string };
  sportSlug: string;
  result: Record<string, any> | null;
  homeScore?: number | null;
  awayScore?: number | null;
  period?: string | null;
  scores?: FixtureScore[];
  externalId?: string;
  // Fields not returned by current API — kept optional
  odds?: EventOdds | null;
  seasonId?: string | null;
  competitionId?: string;
  homeCompetitorId?: string;
  awayCompetitorId?: string;
  pointsCalculated?: boolean;
  createdAt?: string;
  updatedAt?: string;
  season?: { id: string; name: string } | null;
  leagueNames?: string[];
}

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

export interface MatchEvent {
  id: string;
  type: string;
  minute: number | null;
  player: string | null;
  teamSide: 'home' | 'away' | null;
  detail: string | null;
  // Tennis GAME_WON fields
  setNumber?: number | null;
  gameNumber?: number | null;
  winnerSide?: 'home' | 'away' | null;
  isBreak?: boolean;
  setScore?: string | null;
  // Tennis KEY_POINT fields
  pointScore?: string | null;
  isBreakPoint?: boolean;
  isSetPoint?: boolean;
  isMatchPoint?: boolean;
}

export interface MatchStat {
  key: string;
  homeValue: string;
  awayValue: string;
}

export interface MatchDetails {
  events: MatchEvent[];
  stats: MatchStat[];
  lineups: any | null;
  playerStats: any | null;
  enrichedAt: string | null;
  scores: Array<{ period: string; homeScore: number; awayScore: number }>;
}
