import { Controller, Get, Param, Patch, Body, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { EventsService } from '../application/events.service';
import { QueryEventsDto } from './dto/query-events.dto';
import { UpdateEventResultDto } from './dto/update-event-result.dto';

@ApiTags('Events')
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List events (with optional filters)' })
  @ApiResponse({ status: 200 })
  async findAll(@Query() query: QueryEventsDto) {
    return this.eventsService.findAll(query);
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
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200 })
  async findResults(
    @Query('sportSlug') sportSlug?: string,
    @Query('limit') limit?: string,
  ) {
    return this.eventsService.findResults({
      sportSlug,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get event by ID' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 404, description: 'Event not found' })
  async findById(@Param('id') id: string) {
    return this.eventsService.findById(id);
  }

  @Patch(':id/result')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update event result (triggers scoring)' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200 })
  async updateResult(
    @Param('id') id: string,
    @Body() dto: UpdateEventResultDto,
  ) {
    return this.eventsService.updateResult(id, dto.result);
  }
}
