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
