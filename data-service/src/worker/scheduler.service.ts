import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { JobProducer } from './producers/job.producer';
import { CatchUpService } from './catch-up.service';
import { BootstrapCalendarSyncService } from './bootstrap-calendar-sync.service';
import { SeasonRolloverService } from './season-rollover.service';

@Injectable()
export class SchedulerService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(
    private readonly jobProducer: JobProducer,
    private readonly catchUp: CatchUpService,
    private readonly bootstrapCalendar: BootstrapCalendarSyncService,
    private readonly seasonRollover: SeasonRolloverService,
  ) {}

  private stopping = false;

  // Not awaited: Nest only opens the port once bootstrap hooks resolve, and this sync can take minutes (DETTE-001).
  onApplicationBootstrap() {
    void this.runStartupSync();
  }

  onApplicationShutdown() {
    this.stopping = true;
  }

  private async runStartupSync(): Promise<void> {
    const steps: [string, () => Promise<unknown>][] = [
      ['catch-up sync', () => this.catchUp.run()],
      ['per-competition calendar sync', () => this.bootstrapCalendar.run()],
      ['full sync-daily enqueue', () => this.jobProducer.enqueueSyncDaily('full')],
    ];
    for (const [name, run] of steps) {
      if (this.stopping) return;
      const startedAt = Date.now();
      this.logger.log(`Bootstrap: running ${name}`);
      try {
        await run();
        this.logger.log(`Bootstrap: ${name} done in ${Date.now() - startedAt} ms`);
      } catch (err) {
        this.logger.error(`Bootstrap: ${name} failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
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
