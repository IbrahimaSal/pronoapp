import { BadRequestException, Controller, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiResponse } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';

const FOOTBALL_SPORT = {
  slug: 'football',
  name: 'Football',
  icon: '⚽',
};

@ApiTags('Sports')
@Controller('sports')
export class SportsController {
  @Public()
  @Get()
  @ApiOperation({ summary: 'List available sports (V1: football only)' })
  @ApiResponse({ status: 200 })
  getSports() {
    return [FOOTBALL_SPORT];
  }

  @Public()
  @Get(':slug')
  @ApiOperation({ summary: 'Get sport by slug' })
  @ApiParam({ name: 'slug' })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 400 })
  getSportBySlug(@Param('slug') slug: string) {
    if (slug !== 'football') {
      throw new BadRequestException(`Sport non supporté : ${slug}`);
    }
    return FOOTBALL_SPORT;
  }
}
