import { Injectable, Logger } from '@nestjs/common';
import { LiveStrategy } from '../../domain/ports/live.strategy';
import { UnifiedScoreEvent } from '../../domain/models/unified-score-event';
import { UnifiedIncident } from '../../domain/models/unified-incident';
import { SportDevsClient } from '../../shared/sportdevs/sportdevs.client';
import { FootballTranslator } from './football.translator';

@Injectable()
export class SportDevsFootballLiveStrategy implements LiveStrategy {
  readonly sport = 'football';
  readonly type = 'websocket' as const;
  private readonly logger = new Logger(SportDevsFootballLiveStrategy.name);

  private scoreHandlers: Array<(e: UnifiedScoreEvent) => void> = [];
  private incidentHandlers: Array<(e: UnifiedIncident) => void> = [];
  private matchStartHandlers: Array<(eventId: string) => void> = [];
  private matchEndHandlers: Array<(eventId: string) => void> = [];
  private connected = false;

  constructor(
    private readonly client: SportDevsClient,
    private readonly translator: FootballTranslator,
  ) {}

  async connect(competitionIds: string[]): Promise<void> {
    for (const compId of competitionIds) {
      this.client.connectLive(this.sport, compId, (data) => this.handleMessage(data));
    }
    this.connected = true;
    this.logger.log(`Football live connected for ${competitionIds.length} competition(s)`);
  }

  async disconnect(): Promise<void> {
    this.connected = false;
    this.logger.log('Football live disconnected');
  }

  isConnected(): boolean {
    return this.connected;
  }

  onScore(handler: (e: UnifiedScoreEvent) => void): void {
    this.scoreHandlers.push(handler);
  }

  onIncident(handler: (e: UnifiedIncident) => void): void {
    this.incidentHandlers.push(handler);
  }

  onMatchStart(handler: (eventId: string) => void): void {
    this.matchStartHandlers.push(handler);
  }

  onMatchEnd(handler: (eventId: string) => void): void {
    this.matchEndHandlers.push(handler);
  }

  private handleMessage(data: unknown): void {
    const msg = data as Record<string, unknown>;
    const type = msg['type'] as string;

    switch (type) {
      case 'score_update':
        this.emitScore(msg);
        break;
      case 'incident':
        this.emitIncident(msg);
        break;
      case 'match_start':
        this.matchStartHandlers.forEach((h) => h(String(msg['match_id'])));
        break;
      case 'match_end':
        this.matchEndHandlers.forEach((h) => h(String(msg['match_id'])));
        break;
      default:
        this.logger.debug(`Unhandled football WS event: ${type}`);
    }
  }

  private emitScore(msg: Record<string, unknown>): void {
    const event: UnifiedScoreEvent = {
      eventId: String(msg['match_id']),
      sport: this.sport,
      homeScore: Number(msg['home_score'] ?? 0),
      awayScore: Number(msg['away_score'] ?? 0),
      minute: msg['minute'] as number | undefined,
      period: msg['period'] as string | undefined,
      isLive: true,
      updatedAt: new Date(),
    };
    this.scoreHandlers.forEach((h) => h(event));
  }

  private emitIncident(msg: Record<string, unknown>): void {
    const incident = this.translator.toUnified(msg);
    if (incident) {
      this.incidentHandlers.forEach((h) => h(incident));
    }
  }
}
