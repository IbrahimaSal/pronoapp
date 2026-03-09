export interface UnifiedResult {
  eventId: string;
  sport: string;
  homeScore: number;
  awayScore: number;
  winner: 'home' | 'away' | 'draw';
  detail?: Record<string, unknown>;
  finishedAt: Date;
}
