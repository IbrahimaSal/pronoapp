import { footballAdapter } from './football.adapter';
import { FdMatch } from '../../footballdata/football-data.types';

function makeMatch(overrides: Partial<FdMatch> = {}): FdMatch {
  return {
    id: 12345,
    utcDate: '2026-06-15T20:00:00Z',
    status: 'SCHEDULED',
    matchday: 3,
    stage: 'GROUP_STAGE',
    group: null,
    lastUpdated: '2026-06-01T00:00:00Z',
    homeTeam: { id: 1, name: 'France', shortName: 'FRA', tla: 'FRA', crest: 'https://example.com/fra.svg' },
    awayTeam: { id: 2, name: 'Brazil', shortName: 'BRA', tla: 'BRA', crest: 'https://example.com/bra.svg' },
    score: {
      winner: null,
      duration: 'REGULAR',
      fullTime:  { home: null, away: null },
      halfTime:  { home: null, away: null },
    },
    competition: { id: 2000, name: 'FIFA World Cup', code: 'WC', emblem: '' },
    season: { id: 1, startDate: '2026-06-11', endDate: '2026-07-19', currentMatchday: null, winner: null },
    minute: null,
    injuryTime: null,
    ...overrides,
  };
}

describe('footballAdapter', () => {
  it('toMatchExternalId returns string of id', () => {
    expect(footballAdapter.toMatchExternalId(makeMatch())).toBe('12345');
  });

  it('toCompetitionExternalId returns competition code', () => {
    expect(footballAdapter.toCompetitionExternalId(makeMatch())).toBe('WC');
  });

  it('toScheduledAt returns correct UTC date', () => {
    expect(footballAdapter.toScheduledAt(makeMatch())).toEqual(new Date('2026-06-15T20:00:00Z'));
  });

  it('toParticipants maps names and returns flagcdn logo for national teams', () => {
    const p = footballAdapter.toParticipants(makeMatch());
    expect(p.homeName).toBe('France');
    expect(p.awayName).toBe('Brazil');
    // TLA "FRA" → national team → flagcdn.com
    expect(p.homeLogo).toBe('https://flagcdn.com/w40/fr.png');
  });

  it('toParticipants falls back to .png crest for unknown TLA (club team)', () => {
    const m = makeMatch({
      homeTeam: { id: 57, name: 'Arsenal', shortName: 'Arsenal', tla: 'ARS', crest: 'https://crests.football-data.org/57.svg' },
    });
    const p = footballAdapter.toParticipants(m);
    expect(p.homeLogo).toBe('https://crests.football-data.org/57.png');
  });

  it('toParticipants keeps the club crest when a club TLA collides with a FIFA code (club competition)', () => {
    const m = makeMatch({
      competition: { id: 2019, name: 'Serie A', code: 'SA', emblem: '' },
      homeTeam: { id: 100, name: 'AS Roma', shortName: 'Roma', tla: 'ROM', crest: 'https://crests.football-data.org/100.svg' },
      awayTeam: { id: 103, name: 'Bologna FC 1909', shortName: 'Bologna', tla: 'BOL', crest: 'https://crests.football-data.org/103.svg' },
    });
    const p = footballAdapter.toParticipants(m);
    expect(p.homeLogo).toBe('https://crests.football-data.org/100.png');
    expect(p.awayLogo).toBe('https://crests.football-data.org/103.png');
  });

  it('toParticipants returns the flag for the same TLA in a national-team competition (EC)', () => {
    const m = makeMatch({
      competition: { id: 2018, name: 'European Championship', code: 'EC', emblem: '' },
      homeTeam: { id: 811, name: 'Romania', shortName: 'Romania', tla: 'ROM', crest: 'https://crests.football-data.org/811.svg' },
    });
    expect(footballAdapter.toParticipants(m).homeLogo).toBe('https://flagcdn.com/w40/ro.png');
  });

  // Status mapping — 12 cases
  it.each([
    ['SCHEDULED',         'SCHEDULED'],
    ['TIMED',             'SCHEDULED'],
    ['LIVE',              'LIVE'],
    ['IN_PLAY',           'LIVE'],
    ['PAUSED',            'LIVE'],
    ['EXTRA_TIME',        'LIVE'],
    ['PENALTY_SHOOTOUT',  'LIVE'],
    ['FINISHED',          'FINISHED'],
    ['AWARDED',           'FINISHED'],
    ['SUSPENDED',         'SUSPENDED'],
    ['POSTPONED',         'POSTPONED'],
    ['CANCELLED',         'CANCELLED'],
  ])('status %s → %s', (fdStatus, expected) => {
    expect(footballAdapter.toFixtureStatus(makeMatch({ status: fdStatus }))).toBe(expected);
  });

  it('toHomeScore returns null on SCHEDULED (score not yet set)', () => {
    expect(footballAdapter.toHomeScore(makeMatch())).toBeNull();
  });

  it('toAwayScore returns null on SCHEDULED', () => {
    expect(footballAdapter.toAwayScore(makeMatch())).toBeNull();
  });

  it('toHomeScore returns value after FINISHED', () => {
    const m = makeMatch({ score: { winner: 'HOME_TEAM', duration: 'REGULAR', fullTime: { home: 2, away: 1 }, halfTime: { home: 1, away: 0 }, extraTime: null } });
    expect(footballAdapter.toHomeScore(m)).toBe(2);
    expect(footballAdapter.toAwayScore(m)).toBe(1);
  });

  it('toHomeScore returns pre-shootout draw score (extraTime) when duration is PENALTY_SHOOTOUT', () => {
    const m = makeMatch({
      status: 'FINISHED',
      score: {
        winner: 'HOME_TEAM',
        duration: 'PENALTY_SHOOTOUT',
        fullTime:  { home: 1, away: 1 },
        halfTime:  { home: 0, away: 0 },
        extraTime: { home: 1, away: 1 },
      },
    });
    expect(footballAdapter.toHomeScore(m)).toBe(1);
    expect(footballAdapter.toAwayScore(m)).toBe(1);
  });

  it('toHomeScore falls back to fullTime when extraTime is null in PENALTY_SHOOTOUT', () => {
    const m = makeMatch({
      status: 'FINISHED',
      score: {
        winner: 'AWAY_TEAM',
        duration: 'PENALTY_SHOOTOUT',
        fullTime:  { home: 0, away: 0 },
        halfTime:  { home: 0, away: 0 },
        extraTime: null,
      },
    });
    expect(footballAdapter.toHomeScore(m)).toBe(0);
    expect(footballAdapter.toAwayScore(m)).toBe(0);
  });

  it('toLiveHash uses pre-shootout score during PENALTY_SHOOTOUT status', () => {
    const m = makeMatch({
      status: 'PENALTY_SHOOTOUT',
      minute: 120,
      score: {
        winner: null,
        duration: 'PENALTY_SHOOTOUT',
        fullTime:  { home: 2, away: 2 },
        halfTime:  { home: 1, away: 0 },
        extraTime: { home: 2, away: 2 },
      },
    });
    const hash = footballAdapter.toLiveHash(m);
    expect(hash.homeScore).toBe('2');
    expect(hash.awayScore).toBe('2');
    expect(hash.period).toBe('PENALTY_SHOOTOUT');
  });

  it('toRound includes group when present', () => {
    const m = makeMatch({ group: 'GROUP_A' });
    expect(footballAdapter.toRound(m)).toBe('GROUP_STAGE:GROUP_A');
  });

  it('toRound uses stage alone when group is null', () => {
    expect(footballAdapter.toRound(makeMatch({ stage: 'LAST_16' }))).toBe('LAST_16');
  });

  it('toLiveHash uses empty string for null minute', () => {
    const hash = footballAdapter.toLiveHash(makeMatch());
    expect(hash.minute).toBe('');
  });

  it('toSeasonYear extracts start year from season', () => {
    expect(footballAdapter.toSeasonYear(makeMatch())).toBe(2026);
  });

  describe('toKickoffConfirmed (US-113)', () => {
    it('is false for a provisional date (SCHEDULED)', () => {
      expect(footballAdapter.toKickoffConfirmed(makeMatch({ status: 'SCHEDULED' }))).toBe(false);
    });

    it('is true once the league fixed the time (TIMED) or the match started', () => {
      expect(footballAdapter.toKickoffConfirmed(makeMatch({ status: 'TIMED' }))).toBe(true);
      expect(footballAdapter.toKickoffConfirmed(makeMatch({ status: 'IN_PLAY' }))).toBe(true);
      expect(footballAdapter.toKickoffConfirmed(makeMatch({ status: 'FINISHED' }))).toBe(true);
    });
  });
});
