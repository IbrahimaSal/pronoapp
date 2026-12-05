import { FixtureStatus } from '@prisma/client-ds';

export interface ParticipantData {
  homeName: string | null;
  homeLogo: string | null;
  awayName: string | null;
  awayLogo: string | null;
}

export interface LiveHash extends Record<string, string> {
  homeScore: string;
  awayScore: string;
  minute: string;
  period: string;
}

export interface SportAdapter<TMatch> {
  toMatchExternalId(m: TMatch): string;
  toCompetitionExternalId(m: TMatch): string;
  toScheduledAt(m: TMatch): Date;
  toKickoffConfirmed(m: TMatch): boolean;
  toParticipants(m: TMatch): ParticipantData;
  toFixtureStatus(m: TMatch): FixtureStatus;
  toHomeScore(m: TMatch): number | null;
  toAwayScore(m: TMatch): number | null;
  toMatchday(m: TMatch): number | null;
  toRound(m: TMatch): string | null;
  toLiveHash(m: TMatch): LiveHash;
  toSeasonYear(m: TMatch): number;
}
