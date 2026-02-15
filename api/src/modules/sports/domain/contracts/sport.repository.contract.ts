import { Sport } from '../entities/sport.entity';

export interface SportRepositoryContract {
  findAll(): Promise<Sport[]>;
  findById(id: string): Promise<Sport | null>;
  findBySlug(slug: string): Promise<Sport | null>;
  create(sport: Sport): Promise<Sport>;
  upsertBySlug(sport: Sport): Promise<Sport>;
}

export const SPORT_REPOSITORY = Symbol('SPORT_REPOSITORY');
