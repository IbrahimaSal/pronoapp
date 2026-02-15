import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { CompetitionsService } from '../application/competitions.service';
import { QueryCompetitionsDto } from './dto/query-competitions.dto';
import { CompetitionResponseDto, SeasonResponseDto } from './dto/competition-response.dto';

@ApiTags('Competitions')
@Controller('competitions')
export class CompetitionsController {
  constructor(private readonly competitionsService: CompetitionsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List competitions (with optional filters)' })
  @ApiResponse({ status: 200, type: [CompetitionResponseDto] })
  async findAll(@Query() query: QueryCompetitionsDto) {
    return this.competitionsService.findAll(query);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get competition by ID' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200, type: CompetitionResponseDto })
  async findById(@Param('id') id: string) {
    return this.competitionsService.findById(id);
  }

  @Public()
  @Get(':id/seasons')
  @ApiOperation({ summary: 'Get seasons of a competition' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200, type: [SeasonResponseDto] })
  async findSeasons(@Param('id') id: string) {
    return this.competitionsService.findSeasons(id);
  }
}
