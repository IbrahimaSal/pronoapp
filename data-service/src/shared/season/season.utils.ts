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
 * Pour le tennis, AllSports tagge de façon incohérente les Grand Slams de mi-année :
 * des matchs de juin 2026 peuvent avoir league_season "2025" ou "2026".
 * Quand la date du match est disponible, on l'utilise comme filtre primaire pour le tennis.
 */
export function isCurrentSeason(sport: SportType, leagueSeason?: string, scheduledAt?: Date): boolean {
  if (!leagueSeason) return true;
  const year = new Date().getFullYear();
  if (sport === 'TENNIS' && scheduledAt) {
    const seasonStart = new Date(`${year}-01-01T00:00:00Z`);
    const nextSeasonStart = new Date(`${year}-12-01T00:00:00Z`); // 11 mois — couvre ATP Finals (mi-nov) sans risque bord fin déc
    return scheduledAt >= seasonStart && scheduledAt < nextSeasonStart;
  }
  const normalized = normalizeSeason(leagueSeason);
  if (normalized === currentSeason(sport)) return true;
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
