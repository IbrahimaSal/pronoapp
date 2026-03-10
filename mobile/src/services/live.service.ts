import { io, Socket } from 'socket.io-client';
import { API_CONFIG } from '../config/api.config';

export interface LiveScore {
  homeScore: string;
  awayScore: string;
  minute: string | null;
  period: string | null;
  updatedAt: string;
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
  };
}

class LiveService {
  private socket: Socket | null = null;

  connect() {
    if (this.socket?.connected) return;

    this.socket = io(`${API_CONFIG.WS_URL}/live`, {
      path: '/socket.io',
      transports: ['websocket'],
      autoConnect: true,
    });

    this.socket.on('connect', () => console.log('[LiveService] connected'));
    this.socket.on('disconnect', () => console.log('[LiveService] disconnected'));
  }

  subscribeToMatch(fixtureId: string, onScore: (score: LiveScore) => void) {
    if (!this.socket) this.connect();

    this.socket!.emit('subscribe', { fixtureId });

    const handler = (data: { fixtureId: string; data?: Record<string, string> }) => {
      if (data.fixtureId !== fixtureId || !data.data) return;
      onScore({
        homeScore: data.data.homeScore ?? '0',
        awayScore: data.data.awayScore ?? '0',
        minute: data.data.minute ?? null,
        period: data.data.period ?? null,
        updatedAt: data.data.updatedAt ?? new Date().toISOString(),
      });
    };

    this.socket!.on('update', handler);
    this.socket!.on('snapshot', handler);

    return () => {
      this.socket?.off('update', handler);
      this.socket?.off('snapshot', handler);
    };
  }

  unsubscribeFromMatch(fixtureId: string) {
    this.socket?.emit('unsubscribe', { fixtureId });
  }

  async getLiveEvents(sport?: string): Promise<LiveEventDto[]> {
    const params = sport ? `?status=LIVE&sport=${sport.toUpperCase()}` : '?status=LIVE';
    const url = `${API_CONFIG.DS_URL}/api/v1/fixtures/today${params}`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) return [];
    const data: DsFixture[] = await res.json();
    return Array.isArray(data) ? data.map(mapDsFixture) : [];
  }

  disconnect() {
    this.socket?.disconnect();
    this.socket = null;
  }
}

export const liveService = new LiveService();
