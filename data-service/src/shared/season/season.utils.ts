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
 * Pour le tennis, AllSports peut retourner "2026" ou "2025/2026" selon l'endpoint —
 * on accepte les deux en vérifiant que l'année courante est présente dans le label.
 */
export function isCurrentSeason(sport: SportType, leagueSeason?: string): boolean {
  if (!leagueSeason) return true;
  const normalized = normalizeSeason(leagueSeason);
  const current = currentSeason(sport);
  if (normalized === current) return true;
  if (sport === 'TENNIS') {
    return normalized.includes(String(new Date().getFullYear()));
  }
  if (sport === 'FOOTBALL') {
    const year = new Date().getFullYear();
    return normalized === String(year) || normalized === String(year + 1);
  }
  return false;
}
