import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  COMPETITOR_REPOSITORY,
  CompetitorRepositoryContract,
} from '../domain/contracts/competitor.repository.contract';

@Injectable()
export class CompetitorsService {
  constructor(
    @Inject(COMPETITOR_REPOSITORY)
    private readonly competitorRepo: CompetitorRepositoryContract,
  ) {}

  async findAll(filters?: { sportId?: string; search?: string }) {
    const competitors = await this.competitorRepo.findAll(filters);
    return competitors.map((c) => c.toJSON());
  }

  async findById(id: string) {
    const competitor = await this.competitorRepo.findById(id);
    if (!competitor) {
      throw new NotFoundException('Competitor not found');
    }
    return competitor.toJSON();
  }
}
