import { Controller, Get, Param } from '@nestjs/common';

@Controller('competitions')
export class StandingController {
  @Get(':id/standings')
  findStandings(@Param('id') id: string) {
    // Placeholder — AllSports standings endpoint to be implemented
    return { competitionId: id, standings: [] };
  }
}
