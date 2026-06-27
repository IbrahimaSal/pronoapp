import { Controller, Post, Get, Body, Query, Param, BadRequestException, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery, ApiParam } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { PredictionsService } from '../application/predictions.service';
import { CreatePredictionDto } from './dto/create-prediction.dto';

@ApiTags('Predictions')
@ApiBearerAuth()
@Controller('predictions')
export class PredictionsController {
  constructor(private readonly predictionsService: PredictionsService) {}

  @Post()
  @ApiOperation({ summary: 'Create or update a prediction' })
  @ApiResponse({ status: 201 })
  @ApiResponse({ status: 400 })
  async create(
    @CurrentUser('sub') userId: string,
    @Body() dto: CreatePredictionDto,
  ) {
    return this.predictionsService.createPrediction({
      userId,
      fixtureId: dto.fixtureId,
      leagueId: dto.leagueId,
      prediction: dto.prediction,
    });
  }

  @Get('me')
  @ApiOperation({ summary: 'Get my predictions (paginated with fixture data when page is provided)' })
  @ApiQuery({ name: 'fixtureId', required: false })
  @ApiQuery({ name: 'sport', required: false, description: 'football | basketball | tennis' })
  @ApiQuery({ name: 'status', required: false, description: 'pending | scored | skipped' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number (1-based). When provided, returns paginated response with fixture data.' })
  @ApiResponse({ status: 200 })
  async getMyPredictions(
    @CurrentUser('sub') userId: string,
    @Query('fixtureId') fixtureId?: string,
    @Query('sport') sport?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
  ) {
    if (page !== undefined) {
      const pageNum = parseInt(page, 10);
      if (isNaN(pageNum) || pageNum < 1) throw new BadRequestException('page must be a positive integer');
      return this.predictionsService.getMyPredictionsPaginated(
        userId,
        { sport, scoringStatus: status },
        pageNum,
      );
    }
    return this.predictionsService.getMyPredictions(userId, { fixtureId });
  }

  @Get('me/events')
  @ApiOperation({ summary: 'Get my prediction statuses for a list of event IDs' })
  @ApiQuery({ name: 'eventIds', required: true, description: 'Comma-separated fixture UUIDs (max 50)' })
  @ApiResponse({ status: 200 })
  async getMyPredictionsForEvents(
    @CurrentUser('sub') userId: string,
    @Query('eventIds') eventIds: string,
  ) {
    if (!eventIds) throw new BadRequestException('eventIds is required');
    const ids = eventIds.split(',').map((id) => id.trim()).filter(Boolean);
    if (ids.length > 50) throw new BadRequestException('Max 50 event IDs per request');
    return this.predictionsService.getMyPredictionsForEvents(userId, ids);
  }

  @Get('fixture/:fixtureId/leagues')
  @ApiOperation({ summary: 'Get predictions of league members for a given fixture (US-058)' })
  @ApiParam({ name: 'fixtureId', description: 'Fixture UUID' })
  @ApiResponse({ status: 200 })
  async getLeaguesForFixture(
    @CurrentUser('sub') userId: string,
    @Param('fixtureId', ParseUUIDPipe) fixtureId: string,
  ) {
    return this.predictionsService.getLeaguesForFixture(userId, fixtureId);
  }
}
