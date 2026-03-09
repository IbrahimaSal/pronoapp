import { Controller, Get, NotFoundException, Param, Query } from '@nestjs/common';
import { SportType } from '@prisma/client-ds';
import { CompetitionService } from './competition.service';

@Controller('competitions')
export class CompetitionController {
  constructor(private readonly service: CompetitionService) {}

  @Get()
  findAll(@Query('sport') sport?: string, @Query('country') country?: string) {
    return this.service.findAll(sport as SportType | undefined, country);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const competition = await this.service.findById(id);
    if (!competition) throw new NotFoundException(`Competition ${id} not found`);
    return competition;
  }
}
