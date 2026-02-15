import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { CompetitorsService } from '../application/competitors.service';

@ApiTags('Competitors')
@Controller('competitors')
export class CompetitorsController {
  constructor(private readonly competitorsService: CompetitorsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List competitors (with optional filters)' })
  @ApiQuery({ name: 'sportId', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiResponse({ status: 200 })
  async findAll(
    @Query('sportId') sportId?: string,
    @Query('search') search?: string,
  ) {
    return this.competitorsService.findAll({ sportId, search });
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get competitor by ID' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 404, description: 'Competitor not found' })
  async findById(@Param('id') id: string) {
    return this.competitorsService.findById(id);
  }
}
