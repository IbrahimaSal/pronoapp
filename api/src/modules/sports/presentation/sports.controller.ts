import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { SportsService } from '../application/sports.service';
import { SportResponseDto } from './dto/sport-response.dto';

@ApiTags('Sports')
@Controller('sports')
export class SportsController {
  constructor(private readonly sportsService: SportsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List all sports' })
  @ApiResponse({ status: 200, type: [SportResponseDto] })
  async findAll() {
    return this.sportsService.findAll();
  }

  @Public()
  @Get(':slug')
  @ApiOperation({ summary: 'Get a sport by slug' })
  @ApiParam({ name: 'slug', example: 'football' })
  @ApiResponse({ status: 200, type: SportResponseDto })
  @ApiResponse({ status: 404, description: 'Sport not found' })
  async findBySlug(@Param('slug') slug: string) {
    return this.sportsService.findBySlug(slug);
  }
}
