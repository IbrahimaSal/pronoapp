export type EventStatus = 'SCHEDULED' | 'LIVE' | 'FINISHED' | 'CANCELLED' | 'POSTPONED';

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
  // Faux : date provisoire du fournisseur, heure à ne pas afficher (US-113). Absent d'une ancienne API : confirmé.
  kickoffConfirmed?: boolean;
  status: EventStatus;
  matchday: number | null;
  round: string | null;
  homeCompetitor: EventCompetitor;
  awayCompetitor: EventCompetitor;
  competition: { id: string; externalId?: string | null; name: string; slug: string; logoUrl?: string | null };
  sportSlug: string;
  result: Record<string, any> | null;
  homeScore?: number | null;
  awayScore?: number | null;
  minute?: number | null;
  period?: string | null;
  externalId?: string;
  odds?: EventOdds | null;
  oddsHome?: number | null;
  oddsDraw?: number | null;
  oddsAway?: number | null;
  season?: { id: string; name: string } | null;
  leagueNames?: string[];
}

export interface FootballResult {
  homeScore: number;
  awayScore: number;
  htHome?: number;
  htAway?: number;
}

export type EventResult = FootballResult;
