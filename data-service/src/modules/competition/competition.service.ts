import { Inject, Injectable } from '@nestjs/common';
import { Redis } from 'ioredis';
import { SportType } from '@prisma/client-ds';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { REDIS_CLIENT } from '../../shared/redis/redis.provider';

@Injectable()
export class CompetitionService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  async findAll(sport?: SportType, country?: string) {
    const cacheKey = `api:competitions:${sport ?? 'all'}:${country ?? 'all'}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const competitions = await this.prisma.dsCompetition.findMany({
      where: {
        is_active: true,
        ...(sport ? { sport: { slug: sport } } : {}),
        ...(country ? { country: { contains: country, mode: 'insensitive' } } : {}),
      },
      include: { sport: true },
      orderBy: [{ country: 'asc' }, { name: 'asc' }],
    });

    const result = competitions.map((c) => ({
      id: c.id,
      externalId: c.external_id,
      sport: c.sport.slug,
      name: c.name,
      country: c.country,
      logo: c.logo_url,
    }));

    await this.redis.setex(cacheKey, 300, JSON.stringify(result));
    return result;
  }

  async findById(id: string) {
    const cacheKey = `api:competition:${id}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const competition = await this.prisma.dsCompetition.findUnique({
      where: { id },
      include: { sport: true },
    });

    if (!competition) return null;

    const result = {
      id: competition.id,
      externalId: competition.external_id,
      sport: competition.sport.slug,
      name: competition.name,
      country: competition.country,
      logo: competition.logo_url,
    };

    await this.redis.setex(cacheKey, 600, JSON.stringify(result));
    return result;
  }
}
