import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { JobProducer } from './producers/job.producer';
import { CatchUpService } from './catch-up.service';
import { BootstrapCalendarSyncService } from './bootstrap-calendar-sync.service';
import { PresenceService } from '../shared/presence/presence.service';

const ONE_HOUR_MS = 60 * 60 * 1000;

@Injectable()
export class SchedulerService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SchedulerService.name);

  private wasActive = false;
  private lastSleepAt = 0;

  constructor(
    private readonly jobProducer: JobProducer,
    private readonly catchUp: CatchUpService,
    private readonly bootstrapCalendar: BootstrapCalendarSyncService,
    private readonly presence: PresenceService,
  ) {}

  async onApplicationBootstrap() {
    this.logger.log('Bootstrap: running catch-up sync');
    await this.catchUp.run();
    this.logger.log('Bootstrap: running per-competition calendar sync');
    await this.bootstrapCalendar.run();
    this.logger.log('Bootstrap: enqueuing full sync-daily job');
    await this.jobProducer.enqueueSyncDaily('full');
    this.wasActive = await this.presence.isActive();
  }

  // Daily full calendar refresh at 03:00 — always runs regardless of presence
  @Cron('0 3 * * *')
  async syncDailyFull() {
    this.logger.debug('Cron 03h00: enqueuing full sync-daily');
    await this.jobProducer.enqueueSyncDaily('full');
  }

  // Today-only refresh every 10 min — throttled to 1×/hour in sleep mode
  @Cron('*/10 * * * *')
  async syncDailyToday() {
    const active = await this.presence.isActive();
    if (active || this.sleepDue()) {
      if (!active) this.lastSleepAt = Date.now();
      await this.jobProducer.enqueueSyncDaily('today');
    }
  }

  // Stale-resolver every 10 min — throttled to 1×/hour in sleep mode
  @Cron('*/10 * * * *')
  async resolveStale() {
    const active = await this.presence.isActive();
    if (active || this.sleepDue()) {
      if (!active) this.lastSleepAt = Date.now();
      await this.jobProducer.enqueueStaleResolver();
    }
  }

  // Livescore poll every 30s — disabled in sleep mode; triggers immediate sync on wake
  @Cron('*/30 * * * * *')
  async pollLivescore() {
    const active = await this.presence.isActive();
    if (active && !this.wasActive) {
      this.logger.log('Presence: SLEEP → ACTIVE — triggering immediate sync');
      this.jobProducer.enqueueSyncDaily('today').catch(() => null);
    }
    this.wasActive = active;
    if (active) {
      await this.jobProducer.enqueueLivescore();
    }
  }

  private sleepDue(): boolean {
    return Date.now() - this.lastSleepAt >= ONE_HOUR_MS;
  }
}
