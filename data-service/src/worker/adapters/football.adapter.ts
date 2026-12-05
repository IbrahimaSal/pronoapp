import { FixtureStatus } from '@prisma/client-ds';
import { FdMatch } from '../../footballdata/football-data.types';
import { LiveHash, ParticipantData, SportAdapter } from './adapter.interface';
import { nationalTeamFlagUrl } from './national-team-flags';

// Only national-team competitions of the Tier One plan. The team payload does not
// distinguish club / national team, and club TLAs can collide with FIFA codes (ROM, BOL…).
export const NATIONAL_TEAM_COMPETITIONS = new Set(['WC', 'EC']);

/**
 * Resolves the best logo URL for a team.
 * National teams (national-team competition + TLA in mapping) → flagcdn.com PNG.
 * Club teams → football-data SVG crest converted to PNG.
 */
function toPng(url: string | null | undefined, tla: string | null | undefined, competitionCode: string): string | null {
  const flag = NATIONAL_TEAM_COMPETITIONS.has(competitionCode) ? nationalTeamFlagUrl(tla) : null;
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

// For penalty shootout matches, return the pre-shootout score (extraTime = the draw).
// Penalty scores are excluded from prediction scoring.
function preShootoutScore(m: FdMatch): { home: number | null; away: number | null } {
  if (m.score?.duration === 'PENALTY_SHOOTOUT') {
    const et = m.score.extraTime;
    if (et?.home != null && et?.away != null) return et;
  }
  return m.score?.fullTime ?? { home: null, away: null };
}

export const footballAdapter: SportAdapter<FdMatch> = {
  toMatchExternalId: (m) => String(m.id),

  toCompetitionExternalId: (m) => m.competition.code,

  toScheduledAt: (m) => new Date(m.utcDate),

  // SCHEDULED : date provisoire ; TIMED et au-delà : horaire fixé par la ligue.
  toKickoffConfirmed: (m) => m.status !== 'SCHEDULED',

  toParticipants: (m): ParticipantData => ({
    homeName: m.homeTeam.name || null,
    homeLogo: toPng(m.homeTeam.crest, m.homeTeam.tla, m.competition.code),
    awayName: m.awayTeam.name || null,
    awayLogo: toPng(m.awayTeam.crest, m.awayTeam.tla, m.competition.code),
  }),

  toFixtureStatus: (m) => mapStatus(m.status),

  toHomeScore: (m) => preShootoutScore(m).home ?? null,

  toAwayScore: (m) => preShootoutScore(m).away ?? null,

  toMatchday: (m) => m.matchday ?? null,

  toRound: (m) => (m.group ? `${m.stage}:${m.group}` : m.stage ?? null),

  toLiveHash: (m): LiveHash => {
    const score = preShootoutScore(m);
    return {
      homeScore: String(score.home ?? 0),
      awayScore: String(score.away ?? 0),
      minute:    String(m.minute ?? ''),
      period:    m.status,
    };
  },

  toSeasonYear: (m) => new Date(m.season.startDate).getFullYear(),
};
