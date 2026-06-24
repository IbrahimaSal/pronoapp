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
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AdminCompetitionsService } from './admin-competitions.service';
import { AdminUsersService } from './admin-users.service';
import { AdminScoringService } from './admin-scoring.service';
import {
  AdminBadgesService,
  CreateBadgeDto,
  UpdateBadgeDto,
} from './admin-badges.service';

@Controller('admin')
@UseGuards(RolesGuard)
export class AdminController {
  constructor(
    private readonly competitions: AdminCompetitionsService,
    private readonly users: AdminUsersService,
    private readonly scoring: AdminScoringService,
    private readonly badges: AdminBadgesService,
  ) {}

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
  @HttpCode(HttpStatus.NO_CONTENT)
  patchCompetition(
    @Param('id') id: string,
    @Body() body: { isLiveTracked?: boolean; seasonEnd?: string; name?: string },
  ) {
    return this.competitions.patch(id, body);
  }

  @Get('users')
  @Roles(Role.ADMIN, Role.SUPERADMIN)
  listUsers(
    @Query('q') q?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.users.listUsers(q, page ? parseInt(page, 10) : 1, limit ? parseInt(limit, 10) : 20);
  }

  @Get('users/:id')
  @Roles(Role.ADMIN, Role.SUPERADMIN)
  getUser(@Param('id') id: string) {
    return this.users.getUser(id);
  }

  @Patch('users/:id')
  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  patchUser(
    @Param('id') id: string,
    @Body() body: { username?: string; email?: string; avatarUrl?: string; isSuspended?: boolean },
  ) {
    return this.users.patchUser(id, body);
  }

  @Patch('users/:id/role')
  @Roles(Role.SUPERADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  patchUserRole(
    @Param('id') id: string,
    @Body() body: { role: string },
  ) {
    return this.users.patchRole(id, body.role);
  }

  // ─── Scoring admin ──────────────────────────────────────────────────────────

  @Get('scoring/rules')
  @Roles(Role.SUPERADMIN)
  listScoringRules() {
    return this.scoring.listRules();
  }

  @Patch('scoring/rules/:id')
  @Roles(Role.SUPERADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  patchScoringRule(
    @Param('id') id: string,
    @Body() body: { isEnabled?: boolean; defaultPoints?: number; isDefault?: boolean },
  ) {
    return this.scoring.patchRule(id, body);
  }

  @Get('scoring/settings')
  @Roles(Role.SUPERADMIN)
  getScoringSettings() {
    return this.scoring.getSettings();
  }

  @Put('scoring/settings')
  @Roles(Role.SUPERADMIN)
  putScoringSettings(
    @CurrentUser('sub') userId: string,
    @Body() body: { updates: { key: string; value: unknown }[] },
  ) {
    return this.scoring.putSettings(userId, body.updates);
  }

  // ─── Badges admin ───────────────────────────────────────────────────────────

  @Get('badges')
  @Roles(Role.SUPERADMIN)
  listBadges() {
    return this.badges.list();
  }

  @Post('badges')
  @Roles(Role.SUPERADMIN)
  @HttpCode(HttpStatus.CREATED)
  createBadge(@Body() body: CreateBadgeDto) {
    return this.badges.create(body);
  }

  @Patch('badges/:id')
  @Roles(Role.SUPERADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  async patchBadge(@Param('id') id: string, @Body() body: UpdateBadgeDto) {
    await this.badges.update(id, body);
  }

  @Delete('badges/:id')
  @Roles(Role.SUPERADMIN)
  deleteBadge(@Param('id') id: string) {
    return this.badges.remove(id);
  }
}
