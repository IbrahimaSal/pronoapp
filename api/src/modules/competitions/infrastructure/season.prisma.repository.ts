import { Injectable } from '@nestjs/common';
import { SeasonRepositoryContract } from '../domain/contracts/season.repository.contract';
import { Season } from '../domain/entities/season.entity';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class SeasonPrismaRepository implements SeasonRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  async findByCompetitionId(competitionId: string): Promise<Season[]> {
    const seasons = await this.prisma.seasons.findMany({
      where: { competition_id: competitionId },
      orderBy: { start_date: 'desc' },
    });
    return seasons.map(Season.fromPersistence);
  }

  async findById(id: string): Promise<Season | null> {
    const season = await this.prisma.seasons.findUnique({ where: { id } });
    return season ? Season.fromPersistence(season) : null;
  }

  async create(season: Season): Promise<Season> {
    const created = await this.prisma.seasons.create({
      data: {
        id: season.id,
        competition_id: season.competitionId,
        name: season.name,
        start_date: season.startDate,
        end_date: season.endDate,
        is_active: season.isActive,
      },
    });
    return Season.fromPersistence(created);
  }
}
