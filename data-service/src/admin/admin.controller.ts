import { Controller, Get, Inject, Post, Query } from '@nestjs/common';
import { Redis } from 'ioredis';
import { REDIS_CLIENT } from '../shared/redis/redis.provider';
import { JobProducer } from '../worker/producers/job.producer';

@Controller('admin')
export class AdminController {
  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly jobProducer: JobProducer,
  ) {}

  @Get('status')
  async getStatus() {
    const liveCount = await this.redis.get('worker:live-count');
    return { liveCount: parseInt(liveCount ?? '0', 10) };
  }

  @Post('sync')
  async triggerSync(@Query('sport') sport?: string) {
    await this.jobProducer.enqueueSyncDaily(sport);
    return { message: `Sync job enqueued${sport ? ` for ${sport}` : ''}` };
  }

  @Post('livescore')
  async triggerLivescore(@Query('sport') sport?: string) {
    await this.jobProducer.enqueueLivescore(sport);
    return { message: `Livescore poll job enqueued${sport ? ` for ${sport}` : ''}` };
  }
}
