import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { JobProducer } from './producers/job.producer';
import { CatchUpService } from './catch-up.service';
import { BootstrapCalendarSyncService } from './bootstrap-calendar-sync.service';
import { SeasonRolloverService } from './season-rollover.service';

@Injectable()
export class SchedulerService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(
    private readonly jobProducer: JobProducer,
    private readonly catchUp: CatchUpService,
    private readonly bootstrapCalendar: BootstrapCalendarSyncService,
    private readonly seasonRollover: SeasonRolloverService,
  ) {}

  async onApplicationBootstrap() {
    this.logger.log('Bootstrap: running catch-up sync');
    await this.catchUp.run();
    this.logger.log('Bootstrap: running per-competition calendar sync');
    await this.bootstrapCalendar.run();
    this.logger.log('Bootstrap: enqueuing full sync-daily job');
    await this.jobProducer.enqueueSyncDaily('full');
  }

  // Daily new-season check at 04:00 (after the 03:00 full sync) — 1 provider call per tracked competition
  @Cron('0 4 * * *')
  async rolloverSeasons() {
    await this.seasonRollover.run();
  }

  // Daily full calendar refresh at 03:00
  @Cron('0 3 * * *')
  async syncDailyFull() {
    this.logger.debug('Cron 03h00: enqueuing full sync-daily');
    await this.jobProducer.enqueueSyncDaily('full');
  }

  // Today-only refresh every 10 min
  @Cron('*/10 * * * *')
  async syncDailyToday() {
    await this.jobProducer.enqueueSyncDaily('today');
  }

  // Stale-resolver every 10 min
  @Cron('*/10 * * * *')
  async resolveStale() {
    await this.jobProducer.enqueueStaleResolver();
  }

  // Livescore poll every 30s — consumer skips automatically if no live/imminent fixtures
  @Cron('*/30 * * * * *')
  async pollLivescore() {
    await this.jobProducer.enqueueLivescore();
  }
}
