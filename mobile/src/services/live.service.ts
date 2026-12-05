import { io, Socket } from 'socket.io-client';
import { parseLiveMessage, type LiveMessage } from '@matchflair/format';
import { API_CONFIG } from '../config/api.config';

export interface LiveSetScore {
  period: string;
  homeScore: number;
  awayScore: number;
}

export interface LiveScore {
  homeScore: string;
  awayScore: string;
  minute: string | null;
  period: string | null;
  updatedAt: string;
  sets?: LiveSetScore[];
}

export interface LiveEventDto {
  id: string;
  externalId: string | null;
  startsAt: string;
  status: string;
  sportSlug: string;
  competition: { id: string; name: string; slug: string };
  season: { id: string; name: string };
  homeCompetitor: { id: string; name: string; shortName: string | null; logoUrl: string | null };
  awayCompetitor: { id: string; name: string; shortName: string | null; logoUrl: string | null };
  liveScore: LiveScore | null;
  sets?: LiveSetScore[];
}

// Shape retournée par data-service GET /api/v1/fixtures/today?status=LIVE
interface DsFixture {
  id: string;
  sport: string;
  externalId: string;
  competition: { id: string; name: string; country?: string };
  home: { name: string; logo?: string; score?: number };
  away: { name: string; logo?: string; score?: number };
  scheduledAt: string;
  status: string;
  live?: { minute?: string; period?: string; updatedAt?: string };
  sets?: Array<{ period: string; home_score: number; away_score: number }>;
}

function parseSets(raw: unknown): LiveSetScore[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  return (raw as Array<{ period: string; home_score: number; away_score: number }>).map(s => ({
    period: s.period,
    homeScore: s.home_score,
    awayScore: s.away_score,
  }));
}

function mapDsFixture(f: DsFixture): LiveEventDto {
  return {
    id: f.id,
    externalId: f.externalId,
    startsAt: f.scheduledAt,
    status: f.status,
    sportSlug: f.sport.toLowerCase(),
    competition: { id: f.competition.id, name: f.competition.name, slug: f.competition.id },
    season: { id: '', name: '' },
    homeCompetitor: { id: '', name: f.home.name, shortName: null, logoUrl: f.home.logo ?? null },
    awayCompetitor: { id: '', name: f.away.name, shortName: null, logoUrl: f.away.logo ?? null },
    liveScore: {
      homeScore: String(f.home.score ?? 0),
      awayScore: String(f.away.score ?? 0),
      minute: f.live?.minute ?? null,
      period: f.live?.period ?? null,
      updatedAt: f.live?.updatedAt ?? new Date().toISOString(),
    },
    sets: parseSets(f.sets),
  };
}

type ScoreHandler = (score: LiveScore) => void;
type EventHandler = (event: string) => void;

// Direct par la passerelle /live du data-service (ws.gateway.ts) : `subscribe` { fixtureId }, puis `snapshot` et
// `update` qui portent le fixtureId (BUG-033 : l'ancien protocole `subscribe:match` / `score.updated` était celui de
// l'API, auquel l'app ne se connecte pas). La passerelle coupe une connexion inactive : on se reconnecte et on se
// réabonne aux matchs suivis.
class LiveService {
  private socket: Socket | null = null;
  private readonly scoreHandlers = new Map<string, Set<ScoreHandler>>();
  private readonly eventHandlers = new Map<string, Set<EventHandler>>();

  connect() {
    if (this.socket) {
      if (!this.socket.connected) this.socket.connect();
      return;
    }

    this.socket = io(`${API_CONFIG.WS_URL}/live`, {
      path: '/socket.io',
      transports: ['websocket'],
      autoConnect: true,
    });

    this.socket.on('connect', () => {
      for (const fixtureId of this.scoreHandlers.keys()) this.socket?.emit('subscribe', { fixtureId });
    });
    this.socket.on('disconnect', (reason) => {
      if (reason === 'io server disconnect' && this.scoreHandlers.size > 0) this.socket?.connect();
    });
    this.socket.on('snapshot', (payload: unknown) => this.dispatch(parseLiveMessage('snapshot', payload)));
    this.socket.on('update', (payload: unknown) => this.dispatch(parseLiveMessage('update', payload)));
  }

  private dispatch(message: LiveMessage | null) {
    if (!message) return;
    const { fixtureId, score, event } = message;
    if (score) {
      const live: LiveScore = {
        homeScore: String(score.homeScore),
        awayScore: String(score.awayScore),
        minute: score.minute != null ? String(score.minute) : null,
        period: score.period,
        updatedAt: new Date().toISOString(),
      };
      this.scoreHandlers.get(fixtureId)?.forEach((handler) => handler(live));
    }
    if (event) this.eventHandlers.get(fixtureId)?.forEach((handler) => handler(event));
  }

  subscribeToMatch(fixtureId: string, onScore: ScoreHandler, onEvent?: EventHandler) {
    if (!this.socket) this.connect();
    const first = !this.scoreHandlers.has(fixtureId);
    if (first) this.scoreHandlers.set(fixtureId, new Set());
    this.scoreHandlers.get(fixtureId)!.add(onScore);
    if (onEvent) {
      if (!this.eventHandlers.has(fixtureId)) this.eventHandlers.set(fixtureId, new Set());
      this.eventHandlers.get(fixtureId)!.add(onEvent);
    }
    if (first && this.socket?.connected) this.socket.emit('subscribe', { fixtureId });
    return () => {
      this.scoreHandlers.get(fixtureId)?.delete(onScore);
      if (onEvent) this.eventHandlers.get(fixtureId)?.delete(onEvent);
    };
  }

  unsubscribeFromMatch(fixtureId: string) {
    this.scoreHandlers.delete(fixtureId);
    this.eventHandlers.delete(fixtureId);
    this.socket?.emit('unsubscribe', { fixtureId });
  }

  async getLiveEvents(sport?: string): Promise<LiveEventDto[]> {
    const sportParam = sport ? `&sport=${sport.toUpperCase()}` : '';
    const url = `${API_CONFIG.DS_URL}/api/v1/fixtures/today?status=LIVE${sportParam}`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) return [];
    const data: DsFixture[] = await res.json();
    return data.map(mapDsFixture);
  }

  disconnect() {
    this.socket?.disconnect();
    this.socket = null;
  }
}

export const liveService = new LiveService();
