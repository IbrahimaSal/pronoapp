// Passerelle temps réel du data-service. Variable publique (copiée dans le JavaScript du navigateur) : une adresse,
// jamais un secret.
export const LIVE_URL = process.env.NEXT_PUBLIC_LIVE_URL ?? 'https://live.matchflair.app';

// Limite de la passerelle (MAX_FIXTURES_PER_CONNECTION), comme le mobile.
export const MAX_LIVE_FIXTURES = 5;

// Matchs à suivre : en direct, ou programmés dont le coup d'envoi est passé (bascule pas encore reçue).
export function liveFixtureIds(matches: { id: string; status: string; startsAt: string }[], now: Date): string[] {
  return matches
    .filter((m) => m.status === 'LIVE' || (m.status === 'SCHEDULED' && Date.parse(m.startsAt) <= now.getTime()))
    .slice(0, MAX_LIVE_FIXTURES)
    .map((m) => m.id);
}
