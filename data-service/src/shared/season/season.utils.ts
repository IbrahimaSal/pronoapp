/**
 * Retourne la saison en cours au format football-data.org pour FOOTBALL.
 * Format : "2025/2026"
 */
export function currentSeason(): string {
  const now   = new Date();
  const year  = now.getFullYear();
  const month = now.getMonth();
  const start = month >= 7 ? year : year - 1;
  return `${start}/${start + 1}`;
}

/**
 * Normalise un libellé de saison pour la comparaison.
 * "2025-2026" → "2025/2026"
 */
export function normalizeSeason(s: string): string {
  return s.replace(/-/g, '/');
}

/**
 * Retourne true si le fixture appartient à la saison courante,
 * ou si le champ n'est pas fourni (fail-open).
 */
export function isCurrentSeason(_sport: string, leagueSeason?: string, _scheduledAt?: Date): boolean {
  if (!leagueSeason) return true;
  const normalized = normalizeSeason(leagueSeason);
  const season = currentSeason();
  if (normalized === season) return true;
  const year = new Date().getFullYear();
  return normalized === String(year) || normalized === String(year + 1);
}
