/** Season year convention (football-data): the year the season starts. */
export function seasonYearOf(startDate: string): number {
  return new Date(startDate).getUTCFullYear();
}

/** Provider season year if it is more recent than the latest season in DB, else null. */
export function newSeasonYear(latestSeasonYear: number, providerStartDate: string): number | null {
  const year = seasonYearOf(providerStartDate);
  return year > latestSeasonYear ? year : null;
}
