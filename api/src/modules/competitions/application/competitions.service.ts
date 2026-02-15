import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CompetitionType } from '@prisma/client';
import {
  COMPETITION_REPOSITORY,
  CompetitionRepositoryContract,
} from '../domain/contracts/competition.repository.contract';
import {
  SEASON_REPOSITORY,
  SeasonRepositoryContract,
} from '../domain/contracts/season.repository.contract';

@Injectable()
export class CompetitionsService {
  constructor(
    @Inject(COMPETITION_REPOSITORY)
    private readonly competitionRepo: CompetitionRepositoryContract,
    @Inject(SEASON_REPOSITORY)
    private readonly seasonRepo: SeasonRepositoryContract,
  ) {}

  async findAll(filters?: { sportId?: string; type?: CompetitionType }) {
    const competitions = await this.competitionRepo.findAll(filters);
    return competitions.map((c) => c.toJSON());
  }

  async findById(id: string) {
    const competition = await this.competitionRepo.findById(id);
    if (!competition) {
      throw new NotFoundException('Competition not found');
    }
    return competition.toJSON();
  }

  async findSeasons(competitionId: string) {
    const competition = await this.competitionRepo.findById(competitionId);
    if (!competition) {
      throw new NotFoundException('Competition not found');
    }
    const seasons = await this.seasonRepo.findByCompetitionId(competitionId);
    return seasons.map((s) => s.toJSON());
  }
}
