const SCORE = /^\d{1,2}$/;

export function parseScore(raw: unknown): number | null {
  if (typeof raw !== 'string') return null;
  const value = raw.trim();
  return SCORE.test(value) ? Number(value) : null;
}
