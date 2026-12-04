const SECOND = 1_000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const FINE_COUNTDOWN_MS = 5 * MINUTE;

// Format de useCountdown (mobile). null : coup d'envoi passé.
export function formatCountdown(remainingMs: number): string | null {
  if (remainingMs <= 0) return null;
  if (remainingMs <= FINE_COUNTDOWN_MS) {
    const m = Math.floor(remainingMs / MINUTE);
    const s = Math.floor((remainingMs % MINUTE) / SECOND);
    return m > 0 ? `${m}min ${s}s` : `${s}s`;
  }
  const d = Math.floor(remainingMs / DAY);
  const h = Math.floor((remainingMs % DAY) / HOUR);
  const m = Math.floor((remainingMs % HOUR) / MINUTE);
  if (d > 0) return `${d}j ${h}h`;
  return h > 0 ? `${h}h ${m}min` : `${m}min`;
}
