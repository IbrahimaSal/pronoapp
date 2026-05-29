import { Controller, Post, Get, Put, Delete, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { LeaguesService } from '../application/leagues.service';
import { CreateLeagueDto, JoinLeagueDto, UpdateSeasonsDto, UpdateLeagueRulesDto } from './dto/create-league.dto';

@ApiTags('Leagues')
@ApiBearerAuth()
@Controller('leagues')
export class LeaguesController {
  constructor(private readonly leaguesService: LeaguesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new league' })
  @ApiResponse({ status: 201 })
  async create(
    @CurrentUser('sub') userId: string,
    @Body() dto: CreateLeagueDto,
  ) {
    return this.leaguesService.createLeague({
      userId,
      name: dto.name,
      description: dto.description,
      type: dto.type,
      maxMembers: dto.maxMembers,
      competitionIds: dto.seasonIds,
    });
  }

  @Post('join')
  @ApiOperation({ summary: 'Join a league by invite code' })
  @ApiResponse({ status: 200 })
  async join(
    @CurrentUser('sub') userId: string,
    @Body() dto: JoinLeagueDto,
  ) {
    return this.leaguesService.joinLeague(userId, dto.inviteCode);
  }

  @Get('me')
  @ApiOperation({ summary: 'Get my leagues' })
  @ApiResponse({ status: 200 })
  async getMyLeagues(@CurrentUser('sub') userId: string) {
    return this.leaguesService.getMyLeagues(userId);
  }

  @Get('competitions')
  @ApiOperation({ summary: 'List available competitions to follow in a league' })
  @ApiResponse({ status: 200 })
  async getAvailableCompetitions() {
    return this.leaguesService.getAvailableCompetitions();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get league detail (members only)' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200 })
  async getDetail(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
  ) {
    return this.leaguesService.getLeagueDetail(userId, id);
  }

  @Get(':id/leaderboard')
  @ApiOperation({ summary: 'Get league leaderboard (members only)' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200 })
  async getLeaderboard(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
  ) {
    return this.leaguesService.getLeaderboard(userId, id);
  }

  @Get(':id/seasons')
  @ApiOperation({ summary: 'Get league seasons (members only)' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200 })
  async getSeasons(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
  ) {
    return this.leaguesService.getLeagueSeasons(userId, id);
  }

  @Put(':id/seasons')
  @ApiOperation({ summary: 'Update league seasons (admin only)' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200 })
  async updateSeasons(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateSeasonsDto,
  ) {
    return this.leaguesService.updateSeasons(userId, id, dto.seasonIds);
  }

  @Get(':id/rules')
  @ApiOperation({ summary: 'Get league scoring rules (members only)' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200 })
  async getLeagueRules(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
  ) {
    return this.leaguesService.getLeagueRules(userId, id);
  }

  @Put(':id/rules')
  @ApiOperation({ summary: 'Update league scoring rules (admin only)' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200 })
  async updateLeagueRules(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateLeagueRulesDto,
  ) {
    return this.leaguesService.updateLeagueRules(userId, id, dto.rules);
  }

  @Delete(':id/rules/reset')
  @ApiOperation({ summary: 'Reset all league scoring rules to global defaults (admin only)' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200 })
  async resetLeagueRules(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
  ) {
    return this.leaguesService.resetLeagueRules(userId, id);
  }

  @Delete(':id/leave')
  @ApiOperation({ summary: 'Leave a league' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200 })
  async leave(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
  ) {
    await this.leaguesService.leaveLeague(userId, id);
    return { message: 'Left the league' };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a league (creator only)' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 403, description: 'Only the creator can delete' })
  async delete(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
  ) {
    await this.leaguesService.deleteLeague(userId, id);
    return { message: 'League deleted' };
  }
}
