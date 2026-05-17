import { Body, Controller, Get, Inject, Post, Query } from '@nestjs/common';
import { Redis } from 'ioredis';
import { SportType } from '@prisma/client-ds';
import { REDIS_CLIENT } from '../shared/redis/redis.provider';
import { JobProducer } from '../worker/producers/job.producer';
import { BackfillService } from './backfill.service';

@Controller('admin')
export class AdminController {
  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly jobProducer: JobProducer,
    private readonly backfillService: BackfillService,
  ) {}

  @Get('status')
  async getStatus() {
    const liveCount = await this.redis.get('worker:live-count');
    return { liveCount: parseInt(liveCount ?? '0', 10) };
  }

  @Post('sync')
  async triggerSync(@Query('sport') sport?: string) {
    await this.jobProducer.enqueueSyncDaily('full', sport);
    return { message: `Sync job enqueued${sport ? ` for ${sport}` : ''}` };
  }

  @Post('livescore')
  async triggerLivescore(@Query('sport') sport?: string) {
    await this.jobProducer.enqueueLivescore(sport);
    return { message: `Livescore poll job enqueued${sport ? ` for ${sport}` : ''}` };
  }

  @Post('backfill')
  async triggerBackfill(@Query('sport') sport?: string) {
    const results = await this.backfillService.backfill(sport as SportType | undefined);
    const total = results.reduce((acc, r) => acc + r.fetched, 0);
    return { message: `Backfill complete`, total, details: results };
  }

  @Post('backfill/single')
  async triggerBackfillSingle(@Body() body: { sport: string; externalId: string }) {
    const result = await this.backfillService.backfillSingle(
      body.sport.toUpperCase() as SportType,
      body.externalId,
    );
    return { message: `Backfill complete`, ...result };
  }
}
