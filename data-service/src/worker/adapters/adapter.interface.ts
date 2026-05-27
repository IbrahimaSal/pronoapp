import { FixtureStatus } from '@prisma/client-ds';
import { RawFixture } from '../../allsportsapi/allsportsapi.service';

export interface FixtureParticipants {
  homeName: string;
  awayName: string;
  homeLogo?: string;
  awayLogo?: string;
}

export interface FixtureScoreDto {
  period: string;
  homeScore: number;
  awayScore: number;
}

export interface FixtureEventDto {
  type: 'GOAL' | 'YELLOW_CARD' | 'RED_CARD' | 'SUBSTITUTION' | 'PENALTY_GOAL' | 'OWN_GOAL' | 'QUARTER_END' | 'SET_WON';
  minute?: number;
  player?: string;
  teamSide?: 'home' | 'away';
  detail?: string;
}

export interface FixtureStatDto {
  key: string;
  homeValue: string;
  awayValue: string;
}

export interface ISportAdapter {
  toFixtureStatus(raw: RawFixture): FixtureStatus;
  toScheduledAt(raw: RawFixture): Date;
  toParticipants(raw: RawFixture): FixtureParticipants;
  toScores(raw: RawFixture): FixtureScoreDto[];
  toEvents(raw: RawFixture): FixtureEventDto[];
  toStats?(raw: RawFixture): FixtureStatDto[];
  toEventsJson?(raw: RawFixture): Record<string, unknown> | null;
  toStatsJson?(raw: RawFixture): Record<string, unknown> | null;
  toLineupsJson?(raw: RawFixture): Record<string, unknown> | null;
  toLiveHash(raw: RawFixture): Record<string, string>;
  toCompetitionExternalId(raw: RawFixture): string;
  toCompetitionName(raw: RawFixture): string;
  toCompetitionCountry(raw: RawFixture): string;
}
