import { Competitor } from '../entities/competitor.entity';

export interface CompetitorRepositoryContract {
  findAll(filters?: { sportId?: string; search?: string }): Promise<Competitor[]>;
  findById(id: string): Promise<Competitor | null>;
  create(competitor: Competitor): Promise<Competitor>;
}

export const COMPETITOR_REPOSITORY = Symbol('COMPETITOR_REPOSITORY');
