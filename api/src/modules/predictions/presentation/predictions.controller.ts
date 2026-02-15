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
  @ApiResponse({ status: 201, description: 'Prediction created/updated' })
  @ApiResponse({ status: 400, description: 'Invalid prediction' })
  async create(
    @CurrentUser('sub') userId: string,
    @Body() dto: CreatePredictionDto,
  ) {
    return this.predictionsService.createPrediction({
      userId,
      eventId: dto.eventId,
      prediction: dto.prediction,
    });
  }

  @Get('me')
  @ApiOperation({ summary: 'Get my predictions' })
  @ApiQuery({ name: 'eventId', required: false })
  @ApiQuery({ name: 'seasonId', required: false })
  @ApiResponse({ status: 200 })
  async getMyPredictions(
    @CurrentUser('sub') userId: string,
    @Query('eventId') eventId?: string,
    @Query('seasonId') seasonId?: string,
  ) {
    return this.predictionsService.getMyPredictions(userId, { eventId, seasonId });
  }
}
