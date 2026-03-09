import { io, Socket } from 'socket.io-client';
import { API_CONFIG } from '../config/api.config';
import { apiService } from './api.service';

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
  liveScore: Record<string, string> | null;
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

    this.socket.on('connect', () => {
      console.log('[LiveService] connected');
    });

    this.socket.on('disconnect', () => {
      console.log('[LiveService] disconnected');
    });
  }

  subscribeToMatch(internalId: string, onScore: (score: LiveScore) => void) {
    if (!this.socket) this.connect();

    this.socket!.emit('subscribe:match', { matchId: internalId });
    this.socket!.on('score.updated', onScore);

    return () => {
      this.socket?.off('score.updated', onScore);
    };
  }

  unsubscribeFromMatch(internalId: string) {
    this.socket?.emit('unsubscribe:match', { matchId: internalId });
  }

  async getLiveEvents(sport?: string): Promise<LiveEventDto[]> {
    const params = sport ? `?sport=${sport}` : '';
    return apiService.get<LiveEventDto[]>(`${API_CONFIG.ENDPOINTS.LIVE_EVENTS}${params}`);
  }

  disconnect() {
    this.socket?.disconnect();
    this.socket = null;
  }
}

export const liveService = new LiveService();
