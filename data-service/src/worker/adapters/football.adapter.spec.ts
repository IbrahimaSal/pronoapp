import { FootballAdapter } from './football.adapter';
import { RawFixture } from '../../allsportsapi/allsportsapi.service';

function makeRaw(overrides: Partial<RawFixture> = {}): RawFixture {
  return {
    event_key: 1,
    event_date: '2026-05-24',
    event_time: '20:00',
    event_home_team: 'Auxerre',
    event_away_team: 'Lens',
    event_status: '',
    event_live: '0',
    event_final_result: '- -',
    event_winner: null,
    league_key: '168',
    league_name: 'Ligue 1',
    country_name: 'France',
    ...overrides,
  } as RawFixture;
}

describe('FootballAdapter.toFixtureStatus', () => {
  const adapter = new FootballAdapter();

  // ── Existing FINISHED statuses (non-regression) ─────────────────────────────

  it('returns FINISHED for event_status="Finished"', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: 'Finished' }))).toBe('FINISHED');
  });

  it('returns FINISHED for event_status="FT"', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: 'FT' }))).toBe('FINISHED');
  });

  it('returns FINISHED for event_status="AET"', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: 'AET' }))).toBe('FINISHED');
  });

  it('returns FINISHED for event_status="Pen"', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: 'Pen' }))).toBe('FINISHED');
  });

  // ── New FINISHED statuses (BUG-012) ─────────────────────────────────────────

  it('returns FINISHED for event_status="After Pen." (real AllSports string for shootout)', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: 'After Pen.' }))).toBe('FINISHED');
  });

  it('returns FINISHED for event_status="Finished AET"', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: 'Finished AET' }))).toBe('FINISHED');
  });

  it('returns FINISHED for event_status="After ET"', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: 'After ET' }))).toBe('FINISHED');
  });

  it('returns FINISHED for event_status="After Over Time"', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: 'After Over Time' }))).toBe('FINISHED');
  });

  it('returns FINISHED for event_status="Awarded" (walkover on the table)', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: 'Awarded' }))).toBe('FINISHED');
  });

  // ── CANCELLED ───────────────────────────────────────────────────────────────

  it('returns CANCELLED for event_status="Abandoned" (real AllSports string)', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: 'Abandoned' }))).toBe('CANCELLED');
  });

  it('returns CANCELLED for event_status="Cancelled"', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: 'Cancelled' }))).toBe('CANCELLED');
  });

  // ── SCHEDULED / LIVE guards ──────────────────────────────────────────────────

  it('returns SCHEDULED when event_status is empty', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: '' }))).toBe('SCHEDULED');
  });

  it('returns SCHEDULED for event_status="Not Started"', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: 'Not Started' }))).toBe('SCHEDULED');
  });

  it('returns LIVE for event_live="1"', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_live: '1', event_status: '45' }))).toBe('LIVE');
  });

  it('returns LIVE for numeric minute status (e.g. "67")', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_live: '0', event_status: '67' }))).toBe('LIVE');
  });

  it('returns POSTPONED for event_status="Postponed"', () => {
    expect(adapter.toFixtureStatus(makeRaw({ event_status: 'Postponed' }))).toBe('POSTPONED');
  });
});

describe('FootballAdapter.toParticipants', () => {
  const adapter = new FootballAdapter();

  it('reads home_team_logo as primary logo field (BUG-011)', () => {
    const raw = makeRaw({ home_team_logo: 'https://cdn/home.png', away_team_logo: 'https://cdn/away.png' });
    const p = adapter.toParticipants(raw);
    expect(p.homeLogo).toBe('https://cdn/home.png');
    expect(p.awayLogo).toBe('https://cdn/away.png');
  });

  it('falls back to event_home_team_logo when home_team_logo absent', () => {
    const raw = makeRaw({ event_home_team_logo: 'https://cdn/fallback.png' });
    const p = adapter.toParticipants(raw);
    expect(p.homeLogo).toBe('https://cdn/fallback.png');
  });

  it('returns undefined when no logo field present', () => {
    const p = adapter.toParticipants(makeRaw());
    expect(p.homeLogo).toBeUndefined();
    expect(p.awayLogo).toBeUndefined();
  });
});
