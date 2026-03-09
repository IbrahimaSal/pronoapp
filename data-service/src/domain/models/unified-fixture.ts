export interface UnifiedFixture {
  externalId: string;
  sport: string;
  competitionExternalId: string;
  competitionName: string;
  homeTeamExternalId: string;
  homeTeamName: string;
  awayTeamExternalId: string;
  awayTeamName: string;
  scheduledAt: Date;
  venue?: string;
  status: 'SCHEDULED' | 'LIVE' | 'FINISHED' | 'POSTPONED' | 'CANCELLED';
}
