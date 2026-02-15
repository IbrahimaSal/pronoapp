import { Injectable } from '@nestjs/common';
import { CompetitorRepositoryContract } from '../domain/contracts/competitor.repository.contract';
import { Competitor } from '../domain/entities/competitor.entity';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class CompetitorPrismaRepository implements CompetitorRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters?: { sportId?: string; search?: string }): Promise<Competitor[]> {
    const competitors = await this.prisma.competitors.findMany({
      where: {
        ...(filters?.sportId && { sport_id: filters.sportId }),
        ...(filters?.search && {
          name: { contains: filters.search, mode: 'insensitive' as const },
        }),
      },
      orderBy: { name: 'asc' },
      take: 50,
    });
    return competitors.map(Competitor.fromPersistence);
  }

  async findById(id: string): Promise<Competitor | null> {
    const competitor = await this.prisma.competitors.findUnique({ where: { id } });
    return competitor ? Competitor.fromPersistence(competitor) : null;
  }

  async create(competitor: Competitor): Promise<Competitor> {
    const created = await this.prisma.competitors.create({
      data: {
        id: competitor.id,
        sport_id: competitor.sportId,
        name: competitor.name,
        short_name: competitor.shortName,
        logo_url: competitor.logoUrl,
        type: competitor.type,
        external_id: competitor.externalId,
      },
    });
    return Competitor.fromPersistence(created);
  }
}
