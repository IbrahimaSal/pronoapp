import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import WebSocket from 'ws';

export type WsMessageHandler = (data: unknown) => void;

@Injectable()
export class SportDevsClient implements OnModuleDestroy {
  private readonly logger = new Logger(SportDevsClient.name);
  private readonly apiKey: string;
  private readonly baseWsUrl = 'wss://soccer.sportdevs.com';
  private readonly baseRestUrl = 'https://api.sportdevs.com';

  private sockets = new Map<string, WebSocket>();
  private handlers = new Map<string, WsMessageHandler[]>();

  constructor(private readonly config: ConfigService) {
    this.apiKey = this.config.get<string>('SPORTDEVS_API_KEY') ?? '';
  }

  connectLive(sport: string, competitionId: string, onMessage: WsMessageHandler): WebSocket {
    const key = `${sport}:${competitionId}`;

    if (this.sockets.has(key)) {
      this.logger.warn(`WS already open for ${key}`);
      return this.sockets.get(key)!;
    }

    const url = this.buildWsUrl(sport, competitionId);
    const ws = new WebSocket(url, {
      headers: { Authorization: `Bearer ${this.apiKey}` },
    });

    ws.on('open', () => this.logger.log(`WS connected: ${key}`));
    ws.on('message', (raw) => {
      try {
        const data = JSON.parse(raw.toString());
        const handlers = this.handlers.get(key) ?? [];
        handlers.forEach((h) => h(data));
      } catch {
        this.logger.warn(`Unparseable WS message for ${key}`);
      }
    });
    ws.on('error', (err) => this.logger.error(`WS error ${key}: ${err.message}`));
    ws.on('close', (code) => {
      this.logger.warn(`WS closed ${key} (code=${code}), reconnecting in 5s`);
      this.sockets.delete(key);
      setTimeout(() => this.connectLive(sport, competitionId, onMessage), 5000);
    });

    this.sockets.set(key, ws);
    this.handlers.set(key, [onMessage]);
    return ws;
  }

  disconnectLive(sport: string, competitionId: string): void {
    const key = `${sport}:${competitionId}`;
    const ws = this.sockets.get(key);
    if (ws) {
      ws.removeAllListeners('close');
      ws.close();
      this.sockets.delete(key);
      this.handlers.delete(key);
      this.logger.log(`WS disconnected: ${key}`);
    }
  }

  async fetchRest<T>(path: string): Promise<T> {
    const res = await fetch(`${this.baseRestUrl}${path}`, {
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) {
      throw new Error(`SportDevs REST error ${res.status}: ${path}`);
    }

    return res.json() as Promise<T>;
  }

  onModuleDestroy() {
    for (const [key, ws] of this.sockets) {
      ws.removeAllListeners('close');
      ws.close();
      this.logger.log(`WS closed on shutdown: ${key}`);
    }
    this.sockets.clear();
  }

  private buildWsUrl(sport: string, competitionId: string): string {
    const sportPaths: Record<string, string> = {
      football: 'wss://soccer.sportdevs.com',
      basketball: 'wss://basketball.sportdevs.com',
      tennis: 'wss://tennis.sportdevs.com',
      rugby: 'wss://rugby.sportdevs.com',
    };
    const base = sportPaths[sport] ?? `wss://${sport}.sportdevs.com`;
    return `${base}/matches?competition_id=${competitionId}`;
  }
}
