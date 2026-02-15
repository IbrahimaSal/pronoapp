import { CompetitionType } from '@prisma/client';
import { Competition } from '../entities/competition.entity';

export interface CompetitionRepositoryContract {
  findAll(filters?: { sportId?: string; type?: CompetitionType }): Promise<Competition[]>;
  findById(id: string): Promise<Competition | null>;
  findBySlug(slug: string): Promise<Competition | null>;
  create(competition: Competition): Promise<Competition>;
}

export const COMPETITION_REPOSITORY = Symbol('COMPETITION_REPOSITORY');
