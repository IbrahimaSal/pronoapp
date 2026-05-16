import { Inject, Injectable } from '@nestjs/common';
import { Redis } from 'ioredis';
import { FixtureStatus, SportType } from '@prisma/client-ds';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { REDIS_CLIENT } from '../../shared/redis/redis.provider';
import { FixtureSerializer } from './fixture.serializer';

@Injectable()
export class FixtureService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly serializer: FixtureSerializer,
  ) {}

  async findToday(sport?: SportType, status?: FixtureStatus) {
    const cacheKey = `api:fixtures:today:${sport ?? 'all'}:${status ?? 'all'}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const fixtures = await this.prisma.dsFixture.findMany({
      where: {
        scheduled_at: { gte: today, lt: tomorrow },
        ...(sport ? { sport: { slug: sport } } : {}),
        ...(status ? { status } : {}),
        ...(status === 'LIVE' ? { competition: { is_live_tracked: true } } : {}),
      },
      include: { competition: true, sport: true, scores: true },
      orderBy: { scheduled_at: 'asc' },
    });

    const result = await Promise.all(
      fixtures.map(async (f) => {
        const liveHash = f.status === 'LIVE'
          ? await this.redis.hgetall(`fixture:${f.id}:live`)
          : undefined;
        return this.serializer.toResponse(f, f.sport.slug, liveHash && Object.keys(liveHash).length ? liveHash : undefined);
      }),
    );

    // Don't cache LIVE queries — scores change every 30s
    if (status !== 'LIVE') {
      await this.redis.setex(cacheKey, 30, JSON.stringify(result));
    }
    return result;
  }

  async findUpcoming(sport?: SportType, from?: string, to?: string, cursor?: string, limit = 20) {
    const cacheKey = `api:fixtures:upcoming:${sport ?? 'all'}:${from ?? ''}:${to ?? ''}:${cursor ?? ''}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const fromDate = from ? new Date(from) : new Date();
    const toDate = to ? new Date(to) : new Date(Date.now() + 7 * 86400_000);

    const fixtures = await this.prisma.dsFixture.findMany({
      where: {
        scheduled_at: { gte: fromDate, lte: toDate },
        status: { in: ['SCHEDULED'] },
        ...(sport ? { sport: { slug: sport } } : {}),
        ...(cursor ? { id: { gt: cursor } } : {}),
      },
      include: { competition: true, sport: true },
      orderBy: { scheduled_at: 'asc' },
      take: limit + 1,
    });

    const hasMore = fixtures.length > limit;
    const items = hasMore ? fixtures.slice(0, limit) : fixtures;
    const nextCursor = hasMore ? items[items.length - 1].id : null;

    const result = {
      items: items.map((f) => this.serializer.toResponse(f, f.sport.slug)),
      nextCursor,
    };

    await this.redis.setex(cacheKey, 60, JSON.stringify(result));
    return result;
  }

  async findById(id: string) {
    const cacheKey = `api:fixture:${id}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const fixture = await this.prisma.dsFixture.findUnique({
      where: { id },
      include: { competition: true, sport: true, scores: true, events: true },
    });

    if (!fixture) return null;

    const liveHash = fixture.status === 'LIVE'
      ? await this.redis.hgetall(`fixture:${id}:live`)
      : undefined;

    const result = this.serializer.toResponse(
      fixture,
      fixture.sport.slug,
      liveHash && Object.keys(liveHash).length ? liveHash : undefined,
    );

    // TTL depends on status
    const ttl = fixture.status === 'LIVE' ? 15 : fixture.status === 'SCHEDULED' ? 60 : 600;
    await this.redis.setex(cacheKey, ttl, JSON.stringify(result));

    return result;
  }

  async findByCompetition(competitionId: string, cursor?: string, limit = 20) {
    const fixtures = await this.prisma.dsFixture.findMany({
      where: {
        competition_id: competitionId,
        ...(cursor ? { id: { gt: cursor } } : {}),
      },
      include: { sport: true, scores: true },
      orderBy: { scheduled_at: 'desc' },
      take: limit + 1,
    });

    const hasMore = fixtures.length > limit;
    const items = hasMore ? fixtures.slice(0, limit) : fixtures;

    return {
      items: items.map((f) => this.serializer.toResponse(f, f.sport.slug)),
      nextCursor: hasMore ? items[items.length - 1].id : null,
    };
  }
}
