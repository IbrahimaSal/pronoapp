import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { JobProducer } from './producers/job.producer';

@Injectable()
export class SchedulerService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(private readonly jobProducer: JobProducer) {}

  async onApplicationBootstrap() {
    // Enqueue initial sync on startup
    this.logger.log('Bootstrap: enqueuing initial sync-daily job');
    await this.jobProducer.enqueueSyncDaily();
  }

  // Sync daily every 5 minutes for today's fixtures status updates
  @Cron('*/5 * * * *')
  async syncDaily() {
    await this.jobProducer.enqueueSyncDaily();
  }

  // Livescore poll every 30 seconds
  @Cron('*/30 * * * * *')
  async pollLivescore() {
    await this.jobProducer.enqueueLivescore();
  }
}
