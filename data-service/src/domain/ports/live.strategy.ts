import { UnifiedScoreEvent } from '../models/unified-score-event';
import { UnifiedIncident } from '../models/unified-incident';

export type StrategyType = 'websocket' | 'polling' | 'push';

export interface LiveStrategy {
  readonly sport: string;
  readonly type: StrategyType;

  connect(competitionIds: string[]): Promise<void>;
  disconnect(): Promise<void>;
  isConnected(): boolean;

  onScore(handler: (event: UnifiedScoreEvent) => void): void;
  onIncident(handler: (incident: UnifiedIncident) => void): void;
  onMatchStart(handler: (eventId: string) => void): void;
  onMatchEnd(handler: (eventId: string) => void): void;
}
