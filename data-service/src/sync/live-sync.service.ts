import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { StrategyRegistry } from '../strategies/strategy.registry';
import { LiveCacheHandler } from '../handlers/live-cache.handler';
import { TimelineHandler } from '../handlers/timeline.handler';
import { WsRelayHandler } from '../handlers/ws-relay.handler';
import { StreamService } from '../core/redis/stream.service';
import { StreamEvent } from '../domain/events/stream-events';
import { COMPETITION_REGISTRY } from './competition-registry';

@Injectable()
export class LiveSyncService implements OnModuleDestroy {
  private readonly logger = new Logger(LiveSyncService.name);
  private readonly activeSports = new Set<string>();

  constructor(
    private readonly strategyRegistry: StrategyRegistry,
    private readonly liveCache: LiveCacheHandler,
    private readonly timeline: TimelineHandler,
    private readonly wsRelay: WsRelayHandler,
    private readonly stream: StreamService,
  ) {}

  async startLive(sport: string): Promise<void> {
    if (this.activeSports.has(sport)) {
      this.logger.warn(`Live already active for sport: ${sport}`);
      return;
    }

    const strategy = this.strategyRegistry.getLiveStrategy(sport);
    const competitionIds = COMPETITION_REGISTRY
      .filter((c) => c.sport === sport)
      .map((c) => c.externalId);

    strategy.onScore(async (event) => {
      await this.liveCache.handleScoreUpdated(event);
      this.wsRelay.handleScoreUpdated(event);
      await this.stream.publish(StreamEvent.SCORE_UPDATED, {
        eventId: event.eventId,
        sport: event.sport,
        homeScore: event.homeScore,
        awayScore: event.awayScore,
        minute: event.minute,
        period: event.period,
      });
    });

    strategy.onIncident(async (incident) => {
      await this.timeline.handleIncident(incident);
      this.wsRelay.handleIncident(incident);
      await this.stream.publish(StreamEvent.INCIDENT_OCCURRED, {
        eventId: incident.eventId,
        sport: incident.sport,
        type: incident.type,
        minute: incident.minute,
        player: incident.player,
        team: incident.team,
      });
    });

    strategy.onMatchStart(async (eventId) => {
      await this.stream.publish(StreamEvent.MATCH_KICKED_OFF, { eventId, sport });
      this.logger.log(`Match started: ${eventId} (${sport})`);
    });

    strategy.onMatchEnd(async (eventId) => {
      await this.liveCache.removeLiveMatch(eventId);
      await this.stream.publish(StreamEvent.MATCH_FINISHED, { eventId, sport });
      this.logger.log(`Match finished: ${eventId} (${sport})`);
    });

    await strategy.connect(competitionIds);
    this.activeSports.add(sport);
    this.logger.log(`Live sync started for ${sport} (${competitionIds.length} competitions)`);
  }

  async stopLive(sport: string): Promise<void> {
    const strategy = this.strategyRegistry.getLiveStrategy(sport);
    await strategy.disconnect();
    this.activeSports.delete(sport);
    this.logger.log(`Live sync stopped for ${sport}`);
  }

  getStatus(): Record<string, boolean> {
    const result: Record<string, boolean> = {};
    for (const sport of this.strategyRegistry.getSupportedSports()) {
      result[sport] = this.activeSports.has(sport);
    }
    return result;
  }

  async onModuleDestroy() {
    for (const sport of this.activeSports) {
      await this.stopLive(sport);
    }
  }
}
