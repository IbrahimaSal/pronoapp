import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { AdminCompetitionsService } from './admin-competitions.service';

@Controller('admin')
@UseGuards(RolesGuard)
export class AdminController {
  constructor(private readonly competitions: AdminCompetitionsService) {}

  @Get('ping')
  @Roles(Role.SUPERADMIN)
  ping() {
    return { ok: true };
  }

  @Get('stats')
  @Roles(Role.ADMIN, Role.SUPERADMIN)
  getStats() {
    return this.competitions.stats();
  }

  @Get('competitions')
  @Roles(Role.SUPERADMIN)
  listCompetitions() {
    return this.competitions.listActive();
  }

  @Get('competitions/search')
  @Roles(Role.SUPERADMIN)
  searchCompetitions(
    @Query('sport') sport: string,
    @Query('q') q?: string,
    @Query('quick') quick?: string,
    @Query('scope') scope?: string,
  ) {
    return this.competitions.search(sport, q, quick === 'true', scope);
  }

  @Post('competitions')
  @Roles(Role.SUPERADMIN)
  @HttpCode(HttpStatus.CREATED)
  addCompetition(
    @Body() body: {
      externalId: string;
      name: string;
      country?: string;
      sport: string;
      logoUrl?: string;
      seasonStart?: string;
      seasonEnd?: string;
    },
  ) {
    return this.competitions.add(body);
  }

  @Delete('competitions/:id')
  @Roles(Role.SUPERADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeCompetition(@Param('id') id: string) {
    await this.competitions.remove(id);
  }

  @Patch('competitions/:id')
  @Roles(Role.SUPERADMIN)
  patchCompetition(
    @Param('id') id: string,
    @Body() body: { isLiveTracked?: boolean; seasonEnd?: string; name?: string },
  ) {
    return this.competitions.patch(id, body);
  }
}
