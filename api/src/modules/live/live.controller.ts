import { Controller, Get, Inject, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import Redis from 'ioredis';
import { Public } from '../../common/decorators/public.decorator';
import { REDIS_CLIENT } from '../../core/redis/redis.provider';
import { EVENT_REPOSITORY, EventRepositoryContract, EventWithRelations } from '../events/domain/contracts/event.repository.contract';

@ApiTags('live')
@Controller('live')
export class LiveController {
  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    @Inject(EVENT_REPOSITORY) private readonly eventRepo: EventRepositoryContract,
  ) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Get all live events enriched with live score' })
  @ApiQuery({ name: 'sport', required: false })
  async getLiveEvents(@Query('sport') sport?: string) {
    const now = new Date();
    const threeHoursAgo = new Date(now.getTime() - 3 * 3600 * 1000);

    // Real LIVE events from DB (data-service updated them)
    const liveEvents = await this.eventRepo.findAll({
      status: 'LIVE',
      ...(sport && { sportSlug: sport }),
    });

    // Fallback: SCHEDULED events that started < 3h ago (data-service not running)
    const recentScheduled = await this.eventRepo.findAll({
      status: 'SCHEDULED',
      fromDate: threeHoursAgo,
      ...(sport && { sportSlug: sport }),
    });
    const probablyLive = recentScheduled.filter(e => e.event.startsAt <= now);

    // LIVE from DB takes precedence; merge without duplicates
    const liveIds = new Set(liveEvents.map(e => e.event.id));
    const combined = [...liveEvents, ...probablyLive.filter(e => !liveIds.has(e.event.id))];

    const enriched = await Promise.all(
      combined.map(async (e: EventWithRelations) => {
        const externalId = e.event.externalId;
        let liveScore: Record<string, string> | null = null;

        if (externalId) {
          const cached = await this.redis.hgetall(`live:score:${externalId}`);
          if (cached && Object.keys(cached).length > 0) {
            liveScore = cached;
          }
        }

        return {
          id: e.event.id,
          externalId: e.event.externalId,
          startsAt: e.event.startsAt,
          status: e.event.status,
          sportSlug: e.sportSlug,
          competition: e.competition,
          season: e.season,
          homeCompetitor: e.homeCompetitor,
          awayCompetitor: e.awayCompetitor,
          liveScore,
        };
      }),
    );

    return enriched;
  }
}
