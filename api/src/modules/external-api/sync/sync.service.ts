import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { SyncTeamsService } from './sync-teams.service';
import { SyncFixturesService } from './sync-fixtures.service';
import { ApiFootballService } from '../api-football.service';

@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);

  constructor(
    private readonly syncTeams: SyncTeamsService,
    private readonly syncFixtures: SyncFixturesService,
    private readonly apiFootball: ApiFootballService,
  ) {}

  // Sync teams once a week (Monday 3:00 AM)
  @Cron('0 3 * * 1')
  async cronSyncTeams() {
    this.logger.log('[CRON] Starting weekly teams sync...');
    const result = await this.syncTeams.syncAllTeams();
    this.logger.log(`[CRON] Teams sync done: ${result.synced} synced, ${result.errors} errors`);
  }

  // Sync upcoming fixtures 2x/day (6:00 and 18:00)
  @Cron('0 6,18 * * *')
  async cronSyncFixtures() {
    this.logger.log('[CRON] Starting fixtures sync...');
    const result = await this.syncFixtures.syncAllFixtures();
    this.logger.log(`[CRON] Fixtures sync done: ${result.synced} synced, ${result.errors} errors`);
  }

  // Sync live results every 15 minutes
  @Cron('*/15 * * * *')
  async cronSyncLiveResults() {
    this.logger.log('[CRON] Starting live/today results sync...');
    const result = await this.syncFixtures.syncLiveAndTodayResults();
    this.logger.log(`[CRON] Live sync done: ${result.synced} synced, ${result.errors} errors`);
  }

  // Manual triggers (called from admin controller)
  async triggerSyncTeams() {
    return this.syncTeams.syncAllTeams();
  }

  async triggerSyncFixtures() {
    return this.syncFixtures.syncAllFixtures();
  }

  async triggerSyncLive() {
    return this.syncFixtures.syncLiveAndTodayResults();
  }

  getStatus() {
    return {
      remainingRequests: this.apiFootball.getRemainingRequests(),
    };
  }
}
