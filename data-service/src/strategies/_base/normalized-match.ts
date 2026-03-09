export interface NormalizedMatch {
  id: string;
  sport: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: number;
  awayScore: number;
  status: 'live' | 'finished' | 'scheduled';
  elapsed: number | null; // minutes into the match
  competitionId: string;
  competitionName: string;
}
