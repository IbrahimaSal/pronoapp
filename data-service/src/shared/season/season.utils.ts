import { SportType } from '@prisma/client-ds';

/**
 * Retourne la saison en cours au format AllSportsAPI pour un sport donné.
 *   FOOTBALL / BASKETBALL  →  "2025/2026"
 *   TENNIS                 →  "2026"
 */
export function currentSeason(sport: SportType): string {
  const now   = new Date();
  const year  = now.getFullYear();
  const month = now.getMonth(); // 0-indexed

  if (sport === 'TENNIS') return String(year);

  if (sport === 'BASKETBALL') return `${year - 1}/${year}`;

  // FOOTBALL : saison démarre en août
  const start = month >= 7 ? year : year - 1;
  return `${start}/${start + 1}`;
}

/**
 * Normalise un libellé de saison AllSports pour la comparaison.
 * "2025-2026" → "2025/2026"
 */
export function normalizeSeason(s: string): string {
  return s.replace(/-/g, '/');
}

/**
 * Retourne true si le fixture appartient à la saison courante,
 * ou si AllSports ne fournit pas le champ (fail-open).
 */
export function isCurrentSeason(sport: SportType, leagueSeason?: string): boolean {
  if (!leagueSeason) return true; // pas d'info → on ne filtre pas
  return normalizeSeason(leagueSeason) === currentSeason(sport);
}
