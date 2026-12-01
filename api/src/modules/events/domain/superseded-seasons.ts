export interface SeasonRef {
  id: string;
  externalId: string;
  sportSlug: string;
  seasonYear: number;
  fixtureCount: number;
}

/**
 * A season is superseded once a more recent season of the same competition has fixtures.
 * Provider end dates are not used: they are unreliable (e.g. CL end date = end of the league phase).
 */
export function findSupersededSeasonIds(seasons: SeasonRef[]): Set<string> {
  const key = (s: SeasonRef) => `${s.sportSlug}:${s.externalId}`;
  const latestWithFixtures = new Map<string, number>();
  for (const s of seasons) {
    if (s.fixtureCount > 0 && s.seasonYear > (latestWithFixtures.get(key(s)) ?? -Infinity)) {
      latestWithFixtures.set(key(s), s.seasonYear);
    }
  }
  return new Set(
    seasons
      .filter((s) => s.seasonYear < (latestWithFixtures.get(key(s)) ?? -Infinity))
      .map((s) => s.id),
  );
}
