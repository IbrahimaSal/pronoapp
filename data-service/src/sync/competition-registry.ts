export type SyncStrategy = 'FULL_SEASON' | 'ROLLING';

export interface CompetitionConfig {
  externalId: string;
  name: string;
  sport: string;
  syncStrategy: SyncStrategy;
  cronFreq: string;
}

// Configurations initiales — à compléter avec les vrais IDs SportDevs
export const COMPETITION_REGISTRY: CompetitionConfig[] = [
  // Football
  { externalId: '1', name: 'Ligue 1', sport: 'football', syncStrategy: 'FULL_SEASON', cronFreq: '0 3 * * 1' },
  { externalId: '2', name: 'Premier League', sport: 'football', syncStrategy: 'FULL_SEASON', cronFreq: '0 3 * * 1' },
  { externalId: '3', name: 'Champions League', sport: 'football', syncStrategy: 'FULL_SEASON', cronFreq: '0 3 * * 1' },
  // Basketball
  { externalId: '10', name: 'NBA', sport: 'basketball', syncStrategy: 'FULL_SEASON', cronFreq: '0 4 * * 1' },
  { externalId: '11', name: 'Euroleague', sport: 'basketball', syncStrategy: 'FULL_SEASON', cronFreq: '0 4 * * 1' },
  // Tennis
  { externalId: '20', name: 'ATP Tour', sport: 'tennis', syncStrategy: 'ROLLING', cronFreq: '0 6 * * *' },
  { externalId: '21', name: 'WTA Tour', sport: 'tennis', syncStrategy: 'ROLLING', cronFreq: '0 6 * * *' },
  // Rugby
  { externalId: '30', name: 'Top 14', sport: 'rugby', syncStrategy: 'FULL_SEASON', cronFreq: '0 5 * * 1' },
  { externalId: '31', name: 'Six Nations', sport: 'rugby', syncStrategy: 'FULL_SEASON', cronFreq: '0 5 * * 1' },
];
