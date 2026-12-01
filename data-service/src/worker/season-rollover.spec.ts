import { newSeasonYear } from './season-rollover';

describe('newSeasonYear', () => {
  it('returns the provider season year when it is more recent than the latest season in DB', () => {
    expect(newSeasonYear(2025, '2026-08-14')).toBe(2026);
  });

  it('returns null when the provider current season is the one already in DB', () => {
    expect(newSeasonYear(2026, '2026-08-23')).toBeNull();
  });

  it('returns null when the provider is still on an older season (e.g. single-year tournament between editions)', () => {
    expect(newSeasonYear(2026, '2024-06-14')).toBeNull();
  });

  it('uses the year the season starts, even for a season ending the next year', () => {
    expect(newSeasonYear(2025, '2026-09-08')).toBe(2026);
  });
});
