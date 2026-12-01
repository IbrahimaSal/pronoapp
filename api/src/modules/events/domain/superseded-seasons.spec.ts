import { findSupersededSeasonIds, SeasonRef } from './superseded-seasons';

const season = (id: string, externalId: string, seasonYear: number, fixtureCount: number, sportSlug = 'FOOTBALL'): SeasonRef => ({
  id, externalId, seasonYear, fixtureCount, sportSlug,
});

describe('findSupersededSeasonIds', () => {
  it('hides a season replaced by a more recent season with fixtures', () => {
    const ids = findSupersededSeasonIds([season('cl-1', 'CL', 2025, 189), season('cl-2', 'CL', 2026, 144)]);
    expect([...ids]).toEqual(['cl-1']);
  });

  it('keeps a finished season while no more recent season exists', () => {
    expect(findSupersededSeasonIds([season('ec', 'EC', 2024, 51), season('pd', 'PD', 2025, 380)]).size).toBe(0);
  });

  it('keeps the previous season while the more recent one has no fixtures yet', () => {
    expect(findSupersededSeasonIds([season('pd-1', 'PD', 2025, 380), season('pd-2', 'PD', 2026, 0)]).size).toBe(0);
  });

  it('only compares seasons of the same competition and sport', () => {
    const ids = findSupersededSeasonIds([
      season('sa', 'SA', 2025, 380),
      season('pd', 'PD', 2026, 380),
      season('x-foot', 'X', 2025, 10),
      season('x-basket', 'X', 2026, 10, 'BASKETBALL'),
    ]);
    expect(ids.size).toBe(0);
  });

  it('hides every older season, not only the previous one', () => {
    const ids = findSupersededSeasonIds([
      season('wc-1', 'WC', 2018, 64),
      season('wc-2', 'WC', 2022, 64),
      season('wc-3', 'WC', 2026, 104),
    ]);
    expect([...ids].sort()).toEqual(['wc-1', 'wc-2']);
  });
});
