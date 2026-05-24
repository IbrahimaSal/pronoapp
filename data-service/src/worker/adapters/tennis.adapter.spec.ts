import { TennisAdapter } from './tennis.adapter';
import { RawFixture } from '../../allsportsapi/allsportsapi.service';

function makeRaw(overrides: Partial<RawFixture> = {}): RawFixture {
  return {
    event_key: 1,
    event_date: '2026-05-24',
    event_time: '13:00',
    event_home_team: 'K. Zavatska',
    event_away_team: 'L. Bronzetti',
    event_status: '',
    event_live: '0',
    event_final_result: '-',
    event_winner: null,
    league_key: '2155',
    league_name: 'French Open',
    country_name: 'Atp Singles',
    ...overrides,
  } as RawFixture;
}

describe('TennisAdapter.toFixtureStatus', () => {
  const adapter = new TennisAdapter();

  // ── Standard terminal statuses ──────────────────────────────────────────────

  it('returns FINISHED for event_status="Finished"', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: 'Finished' }))).toBe('FINISHED');
  });

  // ── Walk Over / Retired / Default ───────────────────────────────────────────

  it('returns FINISHED for event_status="Walk Over" (exact real AllSports value)', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: 'Walk Over' }))).toBe('FINISHED');
  });

  it('returns FINISHED for event_status="W/O" (documented alias)', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: 'W/O' }))).toBe('FINISHED');
  });

  it('returns FINISHED for event_status="Retired" (player abandon)', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: 'Retired' }))).toBe('FINISHED');
  });

  it('returns FINISHED for event_status="Default" (disqualification)', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: 'Default' }))).toBe('FINISHED');
  });

  // ── event_winner fallback ───────────────────────────────────────────────────

  it('returns FINISHED when event_winner is set and match is not live', () => {
    expect(adapter.toFixtureStatus(makeRaw({
      event_status: '',
      event_live: '0',
      event_winner: 'Second Player',
    }))).toBe('FINISHED');
  });

  it('returns LIVE (not FINISHED) when event_winner is set but match is still live', () => {
    expect(adapter.toFixtureStatus(makeRaw({
      event_status: 'Set 2',
      event_live: '1',
      event_winner: 'Second Player',
    }))).toBe('LIVE');
  });

  // ── SCHEDULED guard ─────────────────────────────────────────────────────────

  it('returns SCHEDULED when event_winner is null and event_status is empty', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_winner: null, event_status: '' }))).toBe('SCHEDULED');
  });

  it('returns SCHEDULED for event_status="Not Started"', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: 'Not Started' }))).toBe('SCHEDULED');
  });

  // ── Other statuses ──────────────────────────────────────────────────────────

  it('returns LIVE for event_live="1"', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_live: '1', event_status: 'Set 1' }))).toBe('LIVE');
  });

  it('returns POSTPONED for event_status="Postponed"', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: 'Postponed' }))).toBe('POSTPONED');
  });

  it('returns CANCELLED for event_status="Cancelled"', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: 'Cancelled' }))).toBe('CANCELLED');
  });
});

describe('TennisAdapter.toScores', () => {
  const adapter = new TennisAdapter();

  it('parses scores from real AllSports "scores" key (score_first / score_second)', () => {
    const raw = makeRaw({
      scores: [
        { score_first: '6', score_second: '2', score_set: '1' },
        { score_first: '4', score_second: '6', score_set: '2' },
        { score_first: '7', score_second: '5', score_set: '3' },
      ] as any,
    });
    const result = adapter.toScores(raw);
    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({ period: 'Set 1', homeScore: 6, awayScore: 2 });
    expect(result[1]).toEqual({ period: 'Set 2', homeScore: 4, awayScore: 6 });
    expect(result[2]).toEqual({ period: 'Set 3', homeScore: 7, awayScore: 5 });
  });

  it('falls back to event_sets key when scores is absent', () => {
    const raw = makeRaw({
      event_sets: [
        { score_first: '6', score_second: '4', score_set: '1' },
      ] as any,
    });
    const result = adapter.toScores(raw);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ period: 'Set 1', homeScore: 6, awayScore: 4 });
  });

  it('returns empty array when both scores and event_sets are absent', () => {
    expect(adapter.toScores(makeRaw())).toEqual([]);
  });

  it('skips set entries with non-numeric values', () => {
    const raw = makeRaw({
      scores: [
        { score_first: '-', score_second: '-', score_set: '1' },
        { score_first: '6', score_second: '3', score_set: '2' },
      ] as any,
    });
    const result = adapter.toScores(raw);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ period: 'Set 2', homeScore: 6, awayScore: 3 });
  });
});

describe('TennisAdapter.toEvents', () => {
  const adapter = new TennisAdapter();

  it('emits SET_WON events for home and away wins', () => {
    const raw = makeRaw({
      scores: [
        { score_first: '6', score_second: '2', score_set: '1' },
        { score_first: '3', score_second: '6', score_set: '2' },
      ] as any,
    });
    const events = adapter.toEvents(raw);
    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({ type: 'SET_WON', detail: 'Set 1', teamSide: 'home' });
    expect(events[1]).toMatchObject({ type: 'SET_WON', detail: 'Set 2', teamSide: 'away' });
  });

  it('returns empty array when no scores available', () => {
    expect(adapter.toEvents(makeRaw())).toEqual([]);
  });
});
