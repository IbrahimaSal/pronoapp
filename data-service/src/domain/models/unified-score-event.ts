export interface UnifiedScoreEvent {
  eventId: string;
  sport: string;
  homeScore: number;
  awayScore: number;
  minute?: number;
  period?: string;
  isLive: boolean;
  updatedAt: Date;
}
