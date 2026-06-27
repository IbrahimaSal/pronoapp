import { localToUTC, footballScheduledAt, tennisScheduledAt, basketballScheduledAt } from './scheduled-at';

/**
 * Ground truth established by calling AllSports API directly (2026-05-23):
 *
 * GET /football/?met=Fixtures&leagueId=168&from=2026-05-26&to=2026-05-26
 *   → St Etienne vs Nice: event_date="2026-05-26", event_time="20:45", country_name="France"
 *   → Correct kick-off = 20h45 CEST (= 18h45 UTC)
 *   → Before fix: stored as 20:45Z → displayed as 22h45 in France (+2h error)
 *
 * GET /tennis/?met=Fixtures&leagueId=2155&from=2026-05-24&to=2026-05-24
 *   → Roland Garros match: event_date="2026-05-24", event_time="20:15", league_key="2155"
 *   → country_name="Atp Singles" (not a real country — league_key used for TZ lookup)
 */

describe('localToUTC — AllSports local time → UTC conversion', () => {
  it('converts France CEST (UTC+2) correctly — Ligue 1 St Etienne vs Nice', () => {
    // AllSports returned "20:45" for a match at 20h45 CEST (18h45 UTC)
    const result = localToUTC('2026-05-26', '20:45', 'Europe/Paris');
    expect(result.toISOString()).toBe('2026-05-26T18:45:00.000Z');
  });

  it('converts England BST (UTC+1) correctly — Premier League', () => {
    // A Premier League match at 15h00 BST = 14h00 UTC
    const result = localToUTC('2026-05-10', '15:00', 'Europe/London');
    expect(result.toISOString()).toBe('2026-05-10T14:00:00.000Z');
  });

  it('converts UTC pass-through for international competitions', () => {
    const result = localToUTC('2026-06-15', '21:00', 'UTC');
    expect(result.toISOString()).toBe('2026-06-15T21:00:00.000Z');
  });

  it('handles winter CET (UTC+1) correctly — Ligue 1 in January', () => {
    // January: CET = UTC+1, not CEST
    const result = localToUTC('2026-01-15', '21:00', 'Europe/Paris');
    expect(result.toISOString()).toBe('2026-01-15T20:00:00.000Z');
  });

  it('handles DST boundary — clocks spring forward correctly', () => {
    // Last Sunday March 2026 = 29 March. Before: CET (+1). After: CEST (+2).
    const beforeDST = localToUTC('2026-03-28', '15:00', 'Europe/Paris'); // still CET
    expect(beforeDST.toISOString()).toBe('2026-03-28T14:00:00.000Z');

    const afterDST = localToUTC('2026-03-30', '15:00', 'Europe/Paris'); // now CEST
    expect(afterDST.toISOString()).toBe('2026-03-30T13:00:00.000Z');
  });
});

describe('footballScheduledAt — uses country_name for timezone', () => {
  it('Ligue 1 (France, CEST): 20:45 local → 18:45 UTC', () => {
    const raw = {
      event_date: '2026-05-26',
      event_time: '20:45',
      country_name: 'France',
    };
    expect(footballScheduledAt(raw).toISOString()).toBe('2026-05-26T18:45:00.000Z');
  });

  it('La Liga (Spain, CEST): 21:00 local → 19:00 UTC', () => {
    const raw = {
      event_date: '2026-05-17',
      event_time: '21:00',
      country_name: 'Spain',
    };
    expect(footballScheduledAt(raw).toISOString()).toBe('2026-05-17T19:00:00.000Z');
  });

  it('Premier League (England, BST): 17:30 local → 16:30 UTC', () => {
    const raw = {
      event_date: '2026-04-18',
      event_time: '17:30',
      country_name: 'England',
    };
    expect(footballScheduledAt(raw).toISOString()).toBe('2026-04-18T16:30:00.000Z');
  });

  it('unknown country defaults to UTC (no offset applied)', () => {
    const raw = {
      event_date: '2026-06-15',
      event_time: '20:00',
      country_name: 'eurocups',
    };
    expect(footballScheduledAt(raw).toISOString()).toBe('2026-06-15T20:00:00.000Z');
  });

  it('missing event_time defaults to 00:00', () => {
    const raw = { event_date: '2026-05-26', country_name: 'France' };
    expect(footballScheduledAt(raw).toISOString()).toBe('2026-05-25T22:00:00.000Z');
  });
});

describe('tennisScheduledAt — uses league_key for timezone (country_name unreliable)', () => {
  it('Roland Garros (2155, Europe/Paris, CEST): 11:00 local → 09:00 UTC', () => {
    // country_name = "Atp Singles" — must NOT be used for TZ lookup
    const raw = {
      event_date: '2026-05-24',
      event_time: '11:00',
      league_key: '2155',
    };
    expect(tennisScheduledAt(raw).toISOString()).toBe('2026-05-24T09:00:00.000Z');
  });

  it('US Open (1217, America/New_York, EDT): 19:00 local → 23:00 UTC', () => {
    const raw = {
      event_date: '2026-08-31',
      event_time: '19:00',
      league_key: '1217',
    };
    expect(tennisScheduledAt(raw).toISOString()).toBe('2026-08-31T23:00:00.000Z');
  });

  it('Australian Open (1236, Australia/Melbourne, AEDT): 11:00 local → 00:00 UTC', () => {
    const raw = {
      event_date: '2026-01-19',
      event_time: '11:00',
      league_key: '1236',
    };
    // Melbourne in January = AEDT = UTC+11
    expect(tennisScheduledAt(raw).toISOString()).toBe('2026-01-19T00:00:00.000Z');
  });

  it('unknown league_key defaults to UTC', () => {
    const raw = {
      event_date: '2026-05-24',
      event_time: '14:00',
      league_key: '9999',
    };
    expect(tennisScheduledAt(raw).toISOString()).toBe('2026-05-24T14:00:00.000Z');
  });
});

describe('basketballScheduledAt — NBA Eastern Time', () => {
  it('NBA (USA, EDT = UTC-4): 20:00 local Sunday → 00:00 UTC Monday', () => {
    // NBA match Sunday 23 May 20:00 ET = Monday 24 May 00:00 UTC = 02:00 CEST
    const raw = {
      event_date: '2026-05-23',
      event_time: '20:00',
      country_name: 'USA',
    };
    expect(basketballScheduledAt(raw).toISOString()).toBe('2026-05-24T00:00:00.000Z');
  });

  it('NBA (USA, EST = UTC-5 in winter): 19:00 local → 00:00 UTC', () => {
    const raw = {
      event_date: '2026-01-15',
      event_time: '19:00',
      country_name: 'USA',
    };
    expect(basketballScheduledAt(raw).toISOString()).toBe('2026-01-16T00:00:00.000Z');
  });

  it('unknown country defaults to America/New_York', () => {
    const raw = {
      event_date: '2026-05-23',
      event_time: '20:00',
    };
    expect(basketballScheduledAt(raw).toISOString()).toBe('2026-05-24T00:00:00.000Z');
  });
});
