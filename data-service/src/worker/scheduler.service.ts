import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { JobProducer } from './producers/job.producer';

@Injectable()
export class SchedulerService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(private readonly jobProducer: JobProducer) {}

  async onApplicationBootstrap() {
    // Full sync on startup — ensures fresh data after a restart
    this.logger.log('Bootstrap: enqueuing full sync-daily job');
    await this.jobProducer.enqueueSyncDaily('full');
  }

  // Daily full calendar refresh at 03:00 — rebuilds the week ahead
  @Cron('0 3 * * *')
  async syncDailyFull() {
    this.logger.debug('Cron 03h00: enqueuing full sync-daily');
    await this.jobProducer.enqueueSyncDaily('full');
  }

  // Lightweight today-only refresh every 10 minutes (skipped if no matches today)
  @Cron('*/10 * * * *')
  async syncDailyToday() {
    await this.jobProducer.enqueueSyncDaily('today');
  }

  // Stale-resolver every 10 minutes — detects SCHEDULED fixtures past their threshold
  @Cron('*/10 * * * *')
  async resolveStale() {
    await this.jobProducer.enqueueStaleResolver();
  }

  // Livescore poll every 30 seconds
  @Cron('*/30 * * * * *')
  async pollLivescore() {
    await this.jobProducer.enqueueLivescore();
  }
}
