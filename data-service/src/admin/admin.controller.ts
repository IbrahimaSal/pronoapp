import { Body, Controller, Get, HttpCode, Inject, Post, Query } from '@nestjs/common';
import { Redis } from 'ioredis';
import { SportType } from '@prisma/client-ds';
import { REDIS_CLIENT } from '../shared/redis/redis.provider';
import { JobProducer } from '../worker/producers/job.producer';
import { BackfillService } from './backfill.service';
import { SeasonRolloverService } from '../worker/season-rollover.service';

@Controller('admin')
export class AdminController {
  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly jobProducer: JobProducer,
    private readonly backfillService: BackfillService,
    private readonly seasonRollover: SeasonRolloverService,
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

  @Post('season-rollover')
  async triggerSeasonRollover(@Query('dryRun') dryRun?: string) {
    const created = await this.seasonRollover.run({ dryRun: dryRun === 'true' });
    return { dryRun: dryRun === 'true', created };
  }

  @Post('backfill/single')
  @HttpCode(202)
  async triggerBackfillSingle(@Body() body: { sport: string; externalId: string }) {
    await this.jobProducer.enqueueBackfillSingle(body.sport, body.externalId);
    return { message: 'Backfill enqueued' };
  }

  @Post('enrich')
  @HttpCode(202)
  async triggerEnrichment(@Query('sport') sport: string) {
    const count = await this.backfillService.enqueueEnrichmentForSport(sport as SportType);
    return { message: `Enrichment enqueued for ${count} fixtures`, count };
  }
}
