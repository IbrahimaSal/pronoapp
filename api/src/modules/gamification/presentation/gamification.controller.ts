import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { RankingScope } from '@prisma/client';
import { Public } from '../../../common/decorators/public.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { GamificationService } from '../application/gamification.service';

@ApiTags('Gamification')
@Controller()
export class GamificationController {
  constructor(private readonly gamificationService: GamificationService) {}

  @Public()
  @Get('leaderboard')
  @ApiOperation({ summary: 'Get leaderboard' })
  @ApiQuery({ name: 'scope', enum: RankingScope })
  @ApiQuery({ name: 'scopeId', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200 })
  async getLeaderboard(
    @Query('scope') scope: RankingScope,
    @Query('scopeId') scopeId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.gamificationService.getLeaderboard(
      scope,
      scopeId,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 50,
    );
  }

  @Get('gamification/stats/me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get my gamification stats (XP, level, streak, badges)' })
  @ApiResponse({ status: 200 })
  async getMyStats(@CurrentUser('sub') userId: string) {
    return this.gamificationService.getMyStats(userId);
  }

  @Get('gamification/badges')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all badges with unlock status for current user' })
  @ApiResponse({ status: 200 })
  async getAllBadgesWithStatus(@CurrentUser('sub') userId: string) {
    return this.gamificationService.getAllBadgesWithStatus(userId);
  }

  @Public()
  @Get('badges')
  @ApiOperation({ summary: 'Get all badges (public, no unlock status)' })
  @ApiResponse({ status: 200 })
  async getAllBadges() {
    return this.gamificationService.getAllBadges();
  }

  @Get('badges/me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get my unlocked badges' })
  @ApiResponse({ status: 200 })
  async getMyBadges(@CurrentUser('sub') userId: string) {
    return this.gamificationService.getMyBadges(userId);
  }
}
