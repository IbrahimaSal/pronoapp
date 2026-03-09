import { Controller, Post, Get, Param, HttpCode, HttpStatus } from '@nestjs/common';
import { LiveSyncService } from '../sync/live-sync.service';
import { RequestGovernor } from '../shared/request-governor';
import { LiveCacheHandler } from '../handlers/live-cache.handler';
import { ApiKeyPool } from '../shared/key-pool/api-key-pool';
import { DailyBudgetPlanner } from '../shared/budget/daily-budget-planner';
import { BudgetPlan } from '../shared/budget/budget-plan.model';

@Controller('admin')
export class AdminController {
  constructor(
    private readonly liveSyncService: LiveSyncService,
    private readonly governor: RequestGovernor,
    private readonly liveCache: LiveCacheHandler,
    private readonly keyPool: ApiKeyPool,
    private readonly budgetPlanner: DailyBudgetPlanner,
  ) {}

  @Post('live/start/:sport')
  @HttpCode(HttpStatus.OK)
  async startLive(@Param('sport') sport: string): Promise<{ message: string }> {
    await this.liveSyncService.startLive(sport);
    return { message: `Live sync started for ${sport}` };
  }

  @Post('live/stop/:sport')
  @HttpCode(HttpStatus.OK)
  async stopLive(@Param('sport') sport: string): Promise<{ message: string }> {
    await this.liveSyncService.stopLive(sport);
    return { message: `Live sync stopped for ${sport}` };
  }

  @Get('live/status')
  getLiveStatus(): Record<string, boolean> {
    return this.liveSyncService.getStatus();
  }

  @Get('budget')
  getBudget(): Record<string, { used: number; limit: number; resetAt: Date }> {
    return this.governor.getBudget();
  }

  @Get('live/matches')
  async getLiveMatches(): Promise<{ matchIds: string[] }> {
    const matchIds = await this.liveCache.getLiveMatchIds();
    return { matchIds };
  }

  @Get('live/score/:eventId')
  async getLiveScore(@Param('eventId') eventId: string): Promise<Record<string, string> | null> {
    return this.liveCache.getLiveScore(eventId);
  }

  @Get('pool/status')
  getPoolStatus() {
    return this.keyPool.getStatus();
  }

  @Get('budget/plan')
  getBudgetPlan(): BudgetPlan | null {
    return this.budgetPlanner.getCurrentPlan();
  }
}
