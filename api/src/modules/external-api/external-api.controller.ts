import { Controller, Post, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { SyncService } from './sync/sync.service';

@ApiTags('Admin - Sync')
@Public()
@Controller('admin/sync')
export class ExternalApiController {
  constructor(private readonly syncService: SyncService) {}

  @Post('teams')
  @ApiOperation({ summary: 'Sync teams for all sports (use once per season)' })
  async syncTeams() {
    const r = await this.syncService.triggerSyncTeams();
    return { message: 'Teams sync completed', ...r };
  }

  @Post('fixtures')
  @ApiOperation({ summary: 'Full season fixture load for all sports (use once per season)' })
  async syncFixtures() {
    const r = await this.syncService.triggerSyncFixtures();
    return { message: 'Fixtures sync completed', ...r };
  }

  @Post('results')
  @ApiOperation({ summary: "Sync today's results only — 4 req total (1 per sport)" })
  async syncResults() {
    const r = await this.syncService.triggerSyncLive();
    return { message: 'Results sync completed', ...r };
  }

  @Post('upcoming')
  @ApiOperation({ summary: 'Sync upcoming fixtures to end of season — football 13 req, basketball 1 req, tennis 1 req, rugby 30 req' })
  async syncUpcoming() {
    const r = await this.syncService.triggerSyncUpcoming();
    return { message: 'Upcoming sync completed', ...r };
  }

  @Post('recent')
  @ApiOperation({ summary: 'Sync last N days for basketball + rugby (free plan workaround, 2 req/day)' })
  async syncRecent(@Query('days') days?: string) {
    const r = await this.syncService.triggerSyncRecent(days ? parseInt(days, 10) : 30);
    return { message: `Recent sync completed (${r.daysProcessed} days)`, ...r };
  }

  @Get('status')
  @ApiOperation({ summary: 'Cache inventory + API budget per sport' })
  async getStatus() {
    return this.syncService.getStatus();
  }
}
