import { Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { EventsService } from '../application/events.service';
import { CompetitionPlayersService } from '../application/competition-players.service';

@ApiTags('Events')
@Controller('events')
export class EventsController {
  constructor(
    private readonly eventsService: EventsService,
    private readonly competitionPlayersService: CompetitionPlayersService,
  ) {}

  @Public()
  @Get('/competitions/:id/players')
  @ApiOperation({ summary: 'Get players for all teams in a competition (from AllSports)' })
  @ApiParam({ name: 'id', description: 'Competition UUID' })
  @ApiResponse({ status: 200 })
  async getCompetitionPlayers(@Param('id') id: string) {
    return this.competitionPlayersService.getPlayersForCompetition(id);
  }

  @Public()
  @Get('/competitions')
  @ApiOperation({ summary: 'List tracked competitions with fixture counts' })
  @ApiQuery({ name: 'sport', required: false })
  @ApiResponse({ status: 200 })
  async findCompetitions(@Query('sport') sport?: string) {
    return this.eventsService.findTrackedCompetitions(sport);
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'List fixtures (with optional filters)' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'sportSlug', required: false })
  @ApiQuery({ name: 'competitionId', required: false })
  @ApiQuery({ name: 'trackedOnly', required: false, type: Boolean })
  @ApiResponse({ status: 200 })
  async findAll(
    @Query('status') status?: string,
    @Query('sportSlug') sportSlug?: string,
    @Query('competitionId') competitionId?: string,
    @Query('trackedOnly') trackedOnly?: string,
  ) {
    return this.eventsService.findAll({ status: status as any, sportSlug, competitionId, trackedOnly: trackedOnly === 'true' });
  }

  @Get('my-upcoming')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get upcoming events filtered by user leagues' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200 })
  async findMyUpcoming(
    @CurrentUser('sub') userId: string,
    @Query('limit') limit?: string,
  ) {
    return this.eventsService.findMyUpcoming(userId, limit ? parseInt(limit, 10) : undefined);
  }

  @Public()
  @Get('upcoming')
  @ApiOperation({ summary: 'Get upcoming events' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200 })
  async findUpcoming(@Query('limit') limit?: string) {
    return this.eventsService.findUpcoming(limit ? parseInt(limit, 10) : undefined);
  }

  @Public()
  @Get('results')
  @ApiOperation({ summary: 'Get finished events (results)' })
  @ApiQuery({ name: 'sportSlug', required: false, type: String })
  @ApiQuery({ name: 'competitionId', required: false, type: String })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'skip', required: false, type: Number })
  @ApiQuery({ name: 'trackedOnly', required: false, type: Boolean })
  @ApiResponse({ status: 200 })
  async findResults(
    @Query('sportSlug') sportSlug?: string,
    @Query('competitionId') competitionId?: string,
    @Query('limit') limit?: string,
    @Query('skip') skip?: string,
    @Query('trackedOnly') trackedOnly?: string,
  ) {
    return this.eventsService.findResults({
      sportSlug,
      competitionId,
      limit: limit ? parseInt(limit, 10) : undefined,
      skip: skip ? parseInt(skip, 10) : undefined,
      trackedOnly: trackedOnly === 'true',
    });
  }

  @Public()
  @Get(':id/details')
  @ApiOperation({ summary: 'Get fixture timeline, stats and lineups' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 404 })
  async getDetails(@Param('id') id: string) {
    return this.eventsService.getDetails(id);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get fixture by ID' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 404 })
  async findById(@Param('id') id: string) {
    return this.eventsService.findById(id);
  }

  @Post(':id/score')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Trigger scoring calculation for a finished fixture' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200 })
  async triggerScoring(@Param('id') id: string) {
    return this.eventsService.triggerScoring(id);
  }
}
