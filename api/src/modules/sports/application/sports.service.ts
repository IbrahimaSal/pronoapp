import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  SPORT_REPOSITORY,
  SportRepositoryContract,
} from '../domain/contracts/sport.repository.contract';

@Injectable()
export class SportsService {
  constructor(
    @Inject(SPORT_REPOSITORY)
    private readonly sportRepository: SportRepositoryContract,
  ) {}

  async findAll() {
    const sports = await this.sportRepository.findAll();
    return sports.map((s) => s.toJSON());
  }

  async findBySlug(slug: string) {
    const sport = await this.sportRepository.findBySlug(slug);
    if (!sport) {
      throw new NotFoundException(`Sport "${slug}" not found`);
    }
    return sport.toJSON();
  }

  async findById(id: string) {
    const sport = await this.sportRepository.findById(id);
    if (!sport) {
      throw new NotFoundException(`Sport not found`);
    }
    return sport.toJSON();
  }
}
