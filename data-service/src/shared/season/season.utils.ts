import { SportType } from '@prisma/client-ds';

/**
 * Retourne la saison en cours au format AllSportsAPI pour un sport donné.
 *   FOOTBALL / BASKETBALL  →  "2025/2026"
 *   TENNIS                 →  "2026"
 */
export function currentSeason(sport: SportType): string {
  const now   = new Date();
  const year  = now.getFullYear();
  const month = now.getMonth();
  switch (sport) {
    case 'TENNIS':     return String(year);
    case 'BASKETBALL': return `${year - 1}/${year}`;
    case 'FOOTBALL': {
      const start = month >= 7 ? year : year - 1;
      return `${start}/${start + 1}`;
    }
    default: {
      const _exhaustive: never = sport;
      throw new Error(`currentSeason: sport non géré: ${_exhaustive}`);
    }
  }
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
 * Pour le tennis, AllSports peut retourner "2026" ou "2025/2026" selon l'endpoint —
 * on accepte les deux en vérifiant que l'année courante est présente dans le label.
 */
export function isCurrentSeason(sport: SportType, leagueSeason?: string): boolean {
  if (!leagueSeason) return true;
  const normalized = normalizeSeason(leagueSeason);
  if (normalized === currentSeason(sport)) return true;
  const year = new Date().getFullYear();
  switch (sport) {
    case 'TENNIS':
      return normalized.includes(String(year));
    case 'FOOTBALL':
      return normalized === String(year) || normalized === String(year + 1);
    case 'BASKETBALL':
      return false;
    default: {
      const _exhaustive: never = sport;
      throw new Error(`isCurrentSeason: sport non géré: ${_exhaustive}`);
    }
  }
}
