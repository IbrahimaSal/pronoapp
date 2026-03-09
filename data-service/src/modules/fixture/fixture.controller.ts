import { Controller, Get, NotFoundException, Param, Query } from '@nestjs/common';
import { FixtureStatus, SportType } from '@prisma/client-ds';
import { FixtureService } from './fixture.service';

@Controller()
export class FixtureController {
  constructor(private readonly service: FixtureService) {}

  @Get('fixtures/today')
  today(
    @Query('sport') sport?: string,
    @Query('status') status?: string,
  ) {
    return this.service.findToday(
      sport as SportType | undefined,
      status as FixtureStatus | undefined,
    );
  }

  @Get('fixtures/upcoming')
  upcoming(
    @Query('sport') sport?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.findUpcoming(
      sport as SportType | undefined,
      from,
      to,
      cursor,
      limit ? parseInt(limit, 10) : 20,
    );
  }

  @Get('fixtures/:id')
  async findOne(@Param('id') id: string) {
    const fixture = await this.service.findById(id);
    if (!fixture) throw new NotFoundException(`Fixture ${id} not found`);
    return fixture;
  }

  @Get('competitions/:id/fixtures')
  byCompetition(
    @Param('id') id: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.findByCompetition(id, cursor, limit ? parseInt(limit, 10) : 20);
  }
}
