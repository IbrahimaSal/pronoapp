import { Injectable } from '@nestjs/common';
import { CompetitionType } from '@prisma/client';
import { CompetitionRepositoryContract } from '../domain/contracts/competition.repository.contract';
import { Competition } from '../domain/entities/competition.entity';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class CompetitionPrismaRepository implements CompetitionRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters?: { sportId?: string; type?: CompetitionType }): Promise<Competition[]> {
    const competitions = await this.prisma.competitions.findMany({
      where: {
        ...(filters?.sportId && { sport_id: filters.sportId }),
        ...(filters?.type && { type: filters.type }),
        is_active: true,
      },
      orderBy: { name: 'asc' },
    });
    return competitions.map(Competition.fromPersistence);
  }

  async findById(id: string): Promise<Competition | null> {
    const competition = await this.prisma.competitions.findUnique({ where: { id } });
    return competition ? Competition.fromPersistence(competition) : null;
  }

  async findBySlug(slug: string): Promise<Competition | null> {
    const competition = await this.prisma.competitions.findUnique({ where: { slug } });
    return competition ? Competition.fromPersistence(competition) : null;
  }

  async create(competition: Competition): Promise<Competition> {
    const created = await this.prisma.competitions.create({
      data: {
        id: competition.id,
        sport_id: competition.sportId,
        name: competition.name,
        slug: competition.slug,
        country: competition.country,
        logo_url: competition.logoUrl,
        type: competition.type,
        is_active: competition.isActive,
      },
    });
    return Competition.fromPersistence(created);
  }
}
