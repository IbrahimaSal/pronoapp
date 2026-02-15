import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery } from '@nestjs/swagger';
import { InsightType } from '@prisma/client';
import { Public } from '../../../common/decorators/public.decorator';
import { InsightsService } from '../application/insights.service';
import { CreateInsightDto } from './dto/create-insight.dto';

@ApiTags('Insights')
@Controller()
export class InsightsController {
  constructor(private readonly insightsService: InsightsService) {}

  @Public()
  @Get('events/:eventId/insights')
  @ApiOperation({ summary: 'Get insights for an event' })
  @ApiParam({ name: 'eventId' })
  @ApiResponse({ status: 200 })
  async findByEvent(@Param('eventId') eventId: string) {
    return this.insightsService.findByEvent(eventId);
  }

  @Public()
  @Get('insights')
  @ApiOperation({ summary: 'List insights (with optional filters)' })
  @ApiQuery({ name: 'sportSlug', required: false })
  @ApiQuery({ name: 'type', required: false, enum: InsightType })
  @ApiResponse({ status: 200 })
  async findAll(
    @Query('sportSlug') sportSlug?: string,
    @Query('type') type?: InsightType,
  ) {
    return this.insightsService.findAll({ sportSlug, type });
  }

  @Post('insights')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create an insight' })
  @ApiResponse({ status: 201 })
  async create(@Body() dto: CreateInsightDto) {
    return this.insightsService.create(dto);
  }
}
