// Messages de la passerelle /live du data-service (ws.gateway.ts) : `snapshot` { fixtureId, data } à l'abonnement,
// `update` { fixtureId, event, data? } ensuite. Les valeurs du hash Redis sont des chaînes.

export type LiveEvent = 'SCORE_UPDATE' | 'MATCH_STARTED' | 'MATCH_FINISHED' | 'MATCH_SUSPENDED';

export interface LiveScore {
  homeScore: number;
  awayScore: number;
  minute: number | null;
  period: string | null;
}

export interface LiveMessage {
  fixtureId: string;
  score: LiveScore | null;
  event: LiveEvent | null;
}

const EVENTS: LiveEvent[] = ['SCORE_UPDATE', 'MATCH_STARTED', 'MATCH_FINISHED', 'MATCH_SUSPENDED'];
const INTEGER = /^\d+$/;

function parseScore(data: unknown): LiveScore | null {
  if (!data || typeof data !== 'object') return null;
  const { homeScore, awayScore, minute, period } = data as Record<string, unknown>;
  if (typeof homeScore !== 'string' || typeof awayScore !== 'string') return null;
  if (!INTEGER.test(homeScore) || !INTEGER.test(awayScore)) return null;
  return {
    homeScore: Number(homeScore),
    awayScore: Number(awayScore),
    minute: typeof minute === 'string' && INTEGER.test(minute) ? Number(minute) : null,
    period: typeof period === 'string' && period !== '' ? period : null,
  };
}

export function parseLiveMessage(kind: 'snapshot' | 'update', payload: unknown): LiveMessage | null {
  if (!payload || typeof payload !== 'object') return null;
  const { fixtureId, event, data } = payload as Record<string, unknown>;
  if (typeof fixtureId !== 'string') return null;
  const known = kind === 'update' && EVENTS.includes(event as LiveEvent) ? (event as LiveEvent) : null;
  return { fixtureId, score: parseScore(data), event: known };
}
