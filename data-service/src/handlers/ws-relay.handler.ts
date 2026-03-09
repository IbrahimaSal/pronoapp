import { Injectable, Logger } from '@nestjs/common';
import { UnifiedScoreEvent } from '../domain/models/unified-score-event';
import { UnifiedIncident } from '../domain/models/unified-incident';
import { LiveGateway } from '../websocket/ws.gateway';

@Injectable()
export class WsRelayHandler {
  private readonly logger = new Logger(WsRelayHandler.name);

  constructor(private readonly gateway: LiveGateway) {}

  handleScoreUpdated(event: UnifiedScoreEvent): void {
    this.gateway.emitToMatch(event.eventId, 'score.updated', {
      homeScore: event.homeScore,
      awayScore: event.awayScore,
      minute: event.minute,
      period: event.period,
    });
  }

  handleIncident(incident: UnifiedIncident): void {
    this.gateway.emitToMatch(incident.eventId, 'incident.occurred', {
      type: incident.type,
      minute: incident.minute,
      player: incident.player,
      team: incident.team,
    });
  }
}
