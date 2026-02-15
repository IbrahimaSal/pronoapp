import { Season } from '../entities/season.entity';

export interface SeasonRepositoryContract {
  findByCompetitionId(competitionId: string): Promise<Season[]>;
  findById(id: string): Promise<Season | null>;
  create(season: Season): Promise<Season>;
}

export const SEASON_REPOSITORY = Symbol('SEASON_REPOSITORY');
