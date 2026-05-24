import { currentSeason, isCurrentSeason, normalizeSeason } from './season.utils';

// Fixed reference date: May 2026 (mid-season for football, tennis year ongoing)
const FIXED_NOW = new Date('2026-05-24T12:00:00Z');

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(FIXED_NOW);
});

afterEach(() => {
  jest.useRealTimers();
});

// ─── normalizeSeason ──────────────────────────────────────────────────────────

describe('normalizeSeason', () => {
  it('replaces dashes with slashes', () => {
    expect(normalizeSeason('2025-2026')).toBe('2025/2026');
  });

  it('leaves slash format unchanged', () => {
    expect(normalizeSeason('2025/2026')).toBe('2025/2026');
  });

  it('leaves single-year format unchanged', () => {
    expect(normalizeSeason('2026')).toBe('2026');
  });
});

// ─── currentSeason ────────────────────────────────────────────────────────────

describe('currentSeason', () => {
  it('FOOTBALL — returns current season (may = pre-august → 2025/2026)', () => {
    expect(currentSeason('FOOTBALL')).toBe('2025/2026');
  });

  it('FOOTBALL — returns next season when month >= August', () => {
    jest.setSystemTime(new Date('2026-08-01T12:00:00Z'));
    expect(currentSeason('FOOTBALL')).toBe('2026/2027');
  });

  it('BASKETBALL — returns previous/current year pair', () => {
    expect(currentSeason('BASKETBALL')).toBe('2025/2026');
  });

  it('TENNIS — returns current year as string', () => {
    expect(currentSeason('TENNIS')).toBe('2026');
  });

  it('throws on unknown sport', () => {
    expect(() => currentSeason('UNKNOWN' as any)).toThrow('currentSeason: sport non géré');
  });
});

// ─── isCurrentSeason ─────────────────────────────────────────────────────────

describe('isCurrentSeason — FOOTBALL', () => {
  it('accepts slash format matching current season', () => {
    expect(isCurrentSeason('FOOTBALL', '2025/2026')).toBe(true);
  });

  it('accepts dash format (AllSports alternate)', () => {
    expect(isCurrentSeason('FOOTBALL', '2025-2026')).toBe(true);
  });

  it('accepts single-year matching current year', () => {
    expect(isCurrentSeason('FOOTBALL', '2026')).toBe(true);
  });

  it('accepts next year (some AllSports entries are early)', () => {
    expect(isCurrentSeason('FOOTBALL', '2027')).toBe(true);
  });

  it('rejects previous season', () => {
    expect(isCurrentSeason('FOOTBALL', '2024/2025')).toBe(false);
  });

  it('rejects clearly old season', () => {
    expect(isCurrentSeason('FOOTBALL', '2023/2024')).toBe(false);
  });

  it('accepts absent leagueSeason (fail-open)', () => {
    expect(isCurrentSeason('FOOTBALL', undefined)).toBe(true);
  });
});

describe('isCurrentSeason — BASKETBALL', () => {
  it('accepts slash format matching current season', () => {
    expect(isCurrentSeason('BASKETBALL', '2025/2026')).toBe(true);
  });

  it('accepts dash format', () => {
    expect(isCurrentSeason('BASKETBALL', '2025-2026')).toBe(true);
  });

  it('rejects previous season', () => {
    expect(isCurrentSeason('BASKETBALL', '2024/2025')).toBe(false);
  });

  it('rejects single-year format (no ambiguity bypass for basketball)', () => {
    expect(isCurrentSeason('BASKETBALL', '2026')).toBe(false);
  });
});

describe('isCurrentSeason — TENNIS', () => {
  it('accepts single-year matching current year', () => {
    expect(isCurrentSeason('TENNIS', '2026')).toBe(true);
  });

  it('accepts slash format containing current year', () => {
    expect(isCurrentSeason('TENNIS', '2025/2026')).toBe(true);
  });

  it('accepts dash format containing current year', () => {
    expect(isCurrentSeason('TENNIS', '2025-2026')).toBe(true);
  });

  it('rejects past year', () => {
    expect(isCurrentSeason('TENNIS', '2025')).toBe(false);
  });

  it('rejects season not containing current year', () => {
    expect(isCurrentSeason('TENNIS', '2024/2025')).toBe(false);
  });
});

describe('isCurrentSeason — exhaustiveness', () => {
  it('throws on unknown sport (propagated from currentSeason or switch default)', () => {
    expect(() => isCurrentSeason('UNKNOWN' as any, '2026')).toThrow('sport non géré');
  });
});
