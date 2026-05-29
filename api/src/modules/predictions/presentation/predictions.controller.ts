import { Controller, Post, Get, Body, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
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
      oddsHome: dto.oddsHome,
      oddsDraw: dto.oddsDraw,
      oddsAway: dto.oddsAway,
    });
  }

  @Get('me')
  @ApiOperation({ summary: 'Get my predictions' })
  @ApiQuery({ name: 'fixtureId', required: false })
  @ApiResponse({ status: 200 })
  async getMyPredictions(
    @CurrentUser('sub') userId: string,
    @Query('fixtureId') fixtureId?: string,
  ) {
    return this.predictionsService.getMyPredictions(userId, { fixtureId });
  }
}
