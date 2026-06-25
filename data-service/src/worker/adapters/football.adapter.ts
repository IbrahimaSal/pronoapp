import { FixtureStatus } from '@prisma/client-ds';
import { FdMatch } from '../../footballdata/football-data.types';
import { LiveHash, ParticipantData, SportAdapter } from './adapter.interface';
import { nationalTeamFlagUrl } from './national-team-flags';

/**
 * Resolves the best logo URL for a team.
 * National teams (TLA in mapping) → flagcdn.com PNG.
 * Club teams → football-data SVG crest converted to PNG.
 */
function toPng(url: string | null | undefined, tla?: string | null): string | null {
  const flag = nationalTeamFlagUrl(tla);
  if (flag) return flag;
  if (!url) return null;
  return url.replace(/\.svg(\?.*)?$/, '.png');
}

function mapStatus(fdStatus: string): FixtureStatus {
  switch (fdStatus) {
    case 'SCHEDULED':
    case 'TIMED':
      return 'SCHEDULED';
    case 'LIVE':
    case 'IN_PLAY':
    case 'PAUSED':
    case 'EXTRA_TIME':
    case 'PENALTY_SHOOTOUT':
      return 'LIVE';
    case 'FINISHED':
    case 'AWARDED':
      return 'FINISHED';
    case 'SUSPENDED':
      return 'SUSPENDED';
    case 'POSTPONED':
      return 'POSTPONED';
    case 'CANCELLED':
      return 'CANCELLED';
    default:
      return 'SCHEDULED';
  }
}

export const footballAdapter: SportAdapter<FdMatch> = {
  toMatchExternalId: (m) => String(m.id),

  toCompetitionExternalId: (m) => m.competition.code,

  toScheduledAt: (m) => new Date(m.utcDate),

  toParticipants: (m): ParticipantData => ({
    homeName: m.homeTeam.name || null,
    homeLogo: toPng(m.homeTeam.crest, m.homeTeam.tla),
    awayName: m.awayTeam.name || null,
    awayLogo: toPng(m.awayTeam.crest, m.awayTeam.tla),
  }),

  toFixtureStatus: (m) => mapStatus(m.status),

  toHomeScore: (m) => m.score?.fullTime?.home ?? null,

  toAwayScore: (m) => m.score?.fullTime?.away ?? null,

  toMatchday: (m) => m.matchday ?? null,

  toRound: (m) => (m.group ? `${m.stage}:${m.group}` : m.stage ?? null),

  toLiveHash: (m): LiveHash => ({
    homeScore: String(m.score?.fullTime?.home ?? 0),
    awayScore: String(m.score?.fullTime?.away ?? 0),
    minute:    String(m.minute ?? ''),
    period:    m.status,
  }),

  toSeasonYear: (m) => new Date(m.season.startDate).getFullYear(),
};
