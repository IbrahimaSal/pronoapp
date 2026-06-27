import { Controller, Get, Inject, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { EVENT_REPOSITORY, EventRepositoryContract } from '../events/domain/contracts/event.repository.contract';

@ApiTags('live')
@Controller('live')
export class LiveController {
  constructor(
    @Inject(EVENT_REPOSITORY) private readonly eventRepo: EventRepositoryContract,
  ) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Get all live fixtures' })
  @ApiQuery({ name: 'sport', required: false })
  async getLiveEvents(@Query('sport') sport?: string) {
    return this.eventRepo.findAll({
      status: 'LIVE',
      ...(sport && { sportSlug: sport }),
    });
  }
}
