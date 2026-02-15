import { Injectable } from '@nestjs/common';
import { SportRepositoryContract } from '../domain/contracts/sport.repository.contract';
import { Sport } from '../domain/entities/sport.entity';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class SportPrismaRepository implements SportRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<Sport[]> {
    const sports = await this.prisma.sports.findMany({
      orderBy: { name: 'asc' },
    });
    return sports.map(Sport.fromPersistence);
  }

  async findById(id: string): Promise<Sport | null> {
    const sport = await this.prisma.sports.findUnique({ where: { id } });
    return sport ? Sport.fromPersistence(sport) : null;
  }

  async findBySlug(slug: string): Promise<Sport | null> {
    const sport = await this.prisma.sports.findUnique({ where: { slug } });
    return sport ? Sport.fromPersistence(sport) : null;
  }

  async create(sport: Sport): Promise<Sport> {
    const created = await this.prisma.sports.create({
      data: {
        id: sport.id,
        name: sport.name,
        slug: sport.slug,
        icon: sport.icon,
      },
    });
    return Sport.fromPersistence(created);
  }

  async upsertBySlug(sport: Sport): Promise<Sport> {
    const upserted = await this.prisma.sports.upsert({
      where: { slug: sport.slug },
      create: {
        id: sport.id,
        name: sport.name,
        slug: sport.slug,
        icon: sport.icon,
      },
      update: {
        name: sport.name,
        icon: sport.icon,
      },
    });
    return Sport.fromPersistence(upserted);
  }
}
