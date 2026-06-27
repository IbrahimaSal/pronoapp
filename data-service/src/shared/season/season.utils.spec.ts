import { currentSeason, isCurrentSeason, normalizeSeason } from './season.utils';

const FIXED_NOW = new Date('2026-05-24T12:00:00Z');

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(FIXED_NOW);
});

afterEach(() => {
  jest.useRealTimers();
});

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

describe('currentSeason', () => {
  it('returns current football season (may = pre-august → 2025/2026)', () => {
    expect(currentSeason()).toBe('2025/2026');
  });

  it('returns next season when month >= August', () => {
    jest.setSystemTime(new Date('2026-08-01T12:00:00Z'));
    expect(currentSeason()).toBe('2026/2027');
  });
});

describe('isCurrentSeason — FOOTBALL', () => {
  it('accepts slash format matching current season', () => {
    expect(isCurrentSeason('FOOTBALL', '2025/2026')).toBe(true);
  });

  it('accepts dash format', () => {
    expect(isCurrentSeason('FOOTBALL', '2025-2026')).toBe(true);
  });

  it('accepts single-year matching current year', () => {
    expect(isCurrentSeason('FOOTBALL', '2026')).toBe(true);
  });

  it('accepts next year', () => {
    expect(isCurrentSeason('FOOTBALL', '2027')).toBe(true);
  });

  it('rejects previous season', () => {
    expect(isCurrentSeason('FOOTBALL', '2024/2025')).toBe(false);
  });

  it('accepts absent leagueSeason (fail-open)', () => {
    expect(isCurrentSeason('FOOTBALL', undefined)).toBe(true);
  });
});
