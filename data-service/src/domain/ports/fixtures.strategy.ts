import { UnifiedFixture } from '../models/unified-fixture';

export interface FixturesStrategy {
  readonly sport: string;

  fetchUpcoming(competitionExternalId: string, days?: number): Promise<UnifiedFixture[]>;
  fetchSeason(competitionExternalId: string, season: string): Promise<UnifiedFixture[]>;
}
