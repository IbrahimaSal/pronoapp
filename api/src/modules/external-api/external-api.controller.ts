import { Controller, Post, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { SyncService } from './sync/sync.service';

@ApiTags('Admin - Sync')
@Public()
@Controller('admin/sync')
export class ExternalApiController {
  constructor(private readonly syncService: SyncService) {}

  @Post('teams')
  @ApiOperation({ summary: 'Trigger teams sync from API-Football' })
  @ApiResponse({ status: 200 })
  async syncTeams() {
    const result = await this.syncService.triggerSyncTeams();
    return { message: 'Teams sync completed', ...result };
  }

  @Post('fixtures')
  @ApiOperation({ summary: 'Trigger fixtures sync from API-Football' })
  @ApiResponse({ status: 200 })
  async syncFixtures() {
    const result = await this.syncService.triggerSyncFixtures();
    return { message: 'Fixtures sync completed', ...result };
  }

  @Post('live')
  @ApiOperation({ summary: 'Trigger live/today results sync' })
  @ApiResponse({ status: 200 })
  async syncLive() {
    const result = await this.syncService.triggerSyncLive();
    return { message: 'Live sync completed', ...result };
  }

  @Get('status')
  @ApiOperation({ summary: 'Get sync status (remaining API requests)' })
  @ApiResponse({ status: 200 })
  getStatus() {
    return this.syncService.getStatus();
  }
}
