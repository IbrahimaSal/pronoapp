import { Injectable, Logger } from '@nestjs/common';
import { LiveStrategy } from '../../domain/ports/live.strategy';
import { UnifiedScoreEvent } from '../../domain/models/unified-score-event';
import { UnifiedIncident } from '../../domain/models/unified-incident';
import { SportDevsClient } from '../../shared/sportdevs/sportdevs.client';
import { BasketballTranslator } from './basketball.translator';

@Injectable()
export class SportDevsBasketballLiveStrategy implements LiveStrategy {
  readonly sport = 'basketball';
  readonly type = 'websocket' as const;
  private readonly logger = new Logger(SportDevsBasketballLiveStrategy.name);

  private scoreHandlers: Array<(e: UnifiedScoreEvent) => void> = [];
  private incidentHandlers: Array<(e: UnifiedIncident) => void> = [];
  private matchStartHandlers: Array<(eventId: string) => void> = [];
  private matchEndHandlers: Array<(eventId: string) => void> = [];
  private connected = false;

  constructor(
    private readonly client: SportDevsClient,
    private readonly translator: BasketballTranslator,
  ) {}

  async connect(competitionIds: string[]): Promise<void> {
    for (const compId of competitionIds) {
      this.client.connectLive(this.sport, compId, (data) => this.handleMessage(data));
    }
    this.connected = true;
    this.logger.log(`Basketball live connected for ${competitionIds.length} competition(s)`);
  }

  async disconnect(): Promise<void> {
    this.connected = false;
  }

  isConnected(): boolean {
    return this.connected;
  }

  onScore(h: (e: UnifiedScoreEvent) => void): void { this.scoreHandlers.push(h); }
  onIncident(h: (e: UnifiedIncident) => void): void { this.incidentHandlers.push(h); }
  onMatchStart(h: (id: string) => void): void { this.matchStartHandlers.push(h); }
  onMatchEnd(h: (id: string) => void): void { this.matchEndHandlers.push(h); }

  private handleMessage(data: unknown): void {
    const msg = data as Record<string, unknown>;
    const type = msg['type'] as string;

    switch (type) {
      case 'score_update':
        this.scoreHandlers.forEach((h) => h({
          eventId: String(msg['match_id']),
          sport: this.sport,
          homeScore: Number(msg['home_score'] ?? 0),
          awayScore: Number(msg['away_score'] ?? 0),
          period: msg['quarter'] as string | undefined,
          isLive: true,
          updatedAt: new Date(),
        }));
        break;
      case 'incident': {
        const incident = this.translator.toUnified(msg);
        if (incident) this.incidentHandlers.forEach((h) => h(incident));
        break;
      }
      case 'match_start':
        this.matchStartHandlers.forEach((h) => h(String(msg['match_id'])));
        break;
      case 'match_end':
        this.matchEndHandlers.forEach((h) => h(String(msg['match_id'])));
        break;
      default:
        this.logger.debug(`Unhandled basketball WS event: ${type}`);
    }
  }
}
