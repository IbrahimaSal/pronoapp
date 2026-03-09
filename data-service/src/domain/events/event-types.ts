import { IncidentType } from '../models/incident-type.enum';

export interface MatchKickedOffPayload {
  eventId: string;
  sport: string;
  homeTeam: string;
  awayTeam: string;
  competition: string;
  kickedOffAt: string;
}

export interface ScoreUpdatedPayload {
  eventId: string;
  sport: string;
  homeScore: number;
  awayScore: number;
  minute?: number;
  period?: string;
}

export interface IncidentOccurredPayload {
  eventId: string;
  sport: string;
  type: IncidentType;
  minute?: number;
  player?: string;
  team: 'home' | 'away';
  detail?: string;
  text: string;
}

export interface MatchFinishedPayload {
  eventId: string;
  sport: string;
  homeScore: number;
  awayScore: number;
  winner: 'home' | 'away' | 'draw';
}

export interface FixturesSyncedPayload {
  competitionId: string;
  sport: string;
  newCount: number;
  updatedCount: number;
}
