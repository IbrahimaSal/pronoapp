import {
  normalizeTeamName,
  TEAM_NAME_OVERRIDES,
  resolveTeamName,
  matchOddsEvent,
  OddsEvent,
} from '../team-name-normalizer';

// ─── normalizeTeamName ───────────────────────────────────────────────────────

describe('normalizeTeamName', () => {
  it.each([
    // Accents
    ['Bayern München',        'bayern munchen'],
    ['Atlético de Madrid',    'atletico de madrid'],
    ["Côte d'Ivoire",         'cote d ivoire'],    // apostrophe → space
    ['Borussia Mönchengladbach', 'borussia monchengladbach'],
    ['Deportivo Alavés',      'deportivo alaves'],
    ['Internazionale Milano', 'internazionale milano'],
    // FC suffix
    ['Arsenal FC',            'arsenal'],
    ['Manchester City FC',    'manchester city'],
    ['Boavista FC',           'boavista'],
    // SC suffix
    ['Vitoria SC',            'vitoria'],
    ['Sporting CP',           'sporting'],
    // Mixed suffixes
    ['1. FC Köln',            'koln'],             // "1." prefix + FC suffix stripped
    ['VfB Stuttgart',         'stuttgart'],
    ['SV Werder Bremen',      'werder bremen'],
    // AS / SS / AC
    ['AS Monaco',             'monaco'],
    ['SS Lazio',              'lazio'],
    ['AC Milan',              'milan'],
    // National teams (no suffix)
    ['France',                'france'],
    ['Brazil',                'brazil'],
    ['United States',         'united states'],
    ['Korea Republic',        'korea republic'],
    // Case
    ['FRANCE',                'france'],
    ['arsenal fc',            'arsenal'],
    // Multiple spaces
    ['Paris  Saint Germain',  'paris saint germain'],
    // Already clean
    ['Chelsea',               'chelsea'],
    ['Liverpool',             'liverpool'],
    // Empty
    ['',                      ''],
  ])('"%s" → "%s"', (input, expected) => {
    expect(normalizeTeamName(input)).toBe(expected);
  });
});

// ─── TEAM_NAME_OVERRIDES coverage ────────────────────────────────────────────

describe('TEAM_NAME_OVERRIDES', () => {
  it('has at least 10 entries', () => {
    expect(Object.keys(TEAM_NAME_OVERRIDES).length).toBeGreaterThanOrEqual(10);
  });

  it.each(Object.entries(TEAM_NAME_OVERRIDES))(
    'maps "%s" → "%s"',
    (from, to) => {
      // Keys are already normalized — resolveTeamName should return the mapped value
      const result = resolveTeamName(
        // "un-normalize" back to a plausible fd name by capitalizing
        from.split(' ').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
      );
      expect(result).toBe(to);
    },
  );

  it('maps United States → usa', () => expect(resolveTeamName('United States')).toBe('usa'));
  it('maps Korea Republic → south korea', () => expect(resolveTeamName('Korea Republic')).toBe('south korea'));
  it('maps Côte d\'Ivoire → ivory coast', () => expect(resolveTeamName("Côte d'Ivoire")).toBe('ivory coast'));
  it('maps Internazionale Milano → inter milan', () => expect(resolveTeamName('Internazionale Milano')).toBe('inter milan'));
  it('maps Wolverhampton Wanderers → wolves', () => expect(resolveTeamName('Wolverhampton Wanderers')).toBe('wolves'));
});

// ─── matchOddsEvent ───────────────────────────────────────────────────────────

function makeEvent(home: string, away: string, time: string): OddsEvent {
  return { id: `${home}-${away}`, home_team: home, away_team: away, commence_time: time };
}

const BASE_DATE = '2026-06-28T19:00:00Z';
const EVENTS: OddsEvent[] = [
  makeEvent('France',     'Morocco',    BASE_DATE),
  makeEvent('Brazil',     'Argentina',  '2026-06-28T22:00:00Z'),
  makeEvent('Bayern Munich', 'Arsenal', '2026-06-29T20:00:00Z'),
  makeEvent('Inter Milan',   'Arsenal', '2026-06-29T18:00:00Z'),
];

describe('matchOddsEvent', () => {
  it('matches national teams exactly', () => {
    const r = matchOddsEvent('France', 'Morocco', BASE_DATE, EVENTS);
    expect(r).not.toBeNull();
    expect(r!.home_team).toBe('France');
  });

  it('matches clubs via accent normalisation (Bayern München → Bayern Munich)', () => {
    const r = matchOddsEvent('Bayern München', 'Arsenal FC', '2026-06-29T20:00:00Z', EVENTS);
    expect(r).not.toBeNull();
    expect(r!.home_team).toBe('Bayern Munich');
  });

  it('matches via override (United States → USA)', () => {
    const events = [makeEvent('USA', 'Mexico', '2026-07-01T20:00:00Z')];
    const r = matchOddsEvent('United States', 'Mexico', '2026-07-01T20:00:00Z', events);
    expect(r).not.toBeNull();
  });

  it('matches via override (Internazionale Milano → Inter Milan)', () => {
    const r = matchOddsEvent('Internazionale Milano', 'Arsenal FC', '2026-06-29T18:00:00Z', EVENTS);
    expect(r).not.toBeNull();
    expect(r!.home_team).toBe('Inter Milan');
  });

  it('returns null when date diff > 1h', () => {
    const r = matchOddsEvent('France', 'Morocco', '2026-06-28T21:01:00Z', EVENTS);
    expect(r).toBeNull();
  });

  it('returns null when teams differ', () => {
    const r = matchOddsEvent('France', 'Brazil', BASE_DATE, EVENTS);
    expect(r).toBeNull();
  });

  it('returns null for empty events list', () => {
    expect(matchOddsEvent('France', 'Morocco', BASE_DATE, [])).toBeNull();
  });

  it('does not match home/away when swapped', () => {
    const r = matchOddsEvent('Morocco', 'France', BASE_DATE, EVENTS);
    expect(r).toBeNull();
  });

  it('accepts date within ±1h boundary (exactly 3600s)', () => {
    const late = new Date(new Date(BASE_DATE).getTime() + 3_600_000).toISOString();
    const r = matchOddsEvent('France', 'Morocco', late, EVENTS);
    expect(r).not.toBeNull();
  });

  it('rejects date at 3601s diff', () => {
    const tooLate = new Date(new Date(BASE_DATE).getTime() + 3_601_000).toISOString();
    const r = matchOddsEvent('France', 'Morocco', tooLate, EVENTS);
    expect(r).toBeNull();
  });
});
