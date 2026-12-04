// Renouveler une minute avant l'échéance : une requête lancée juste avant ne doit pas arriver avec un jeton échu.
export const REFRESH_MARGIN_MS = 60_000;

export function needsRefresh(accessExpiresAt: number, now: number, marginMs = REFRESH_MARGIN_MS): boolean {
  return accessExpiresAt - now <= marginMs;
}
