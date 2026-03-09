import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { ApiFootballService } from '../api-football.service';
import { ApiSportsMultiService } from '../api-sports-multi.service';
import { SLUG_TO_LEAGUE_ID, mapTeamToCompetitor } from '../mappers/api-football.mapper';
import { BASKETBALL_SLUG_TO_ID, RUGBY_SLUG_TO_ID } from '../mappers/api-sports-multi.mapper';
import { randomUUID } from 'crypto';

@Injectable()
export class SyncTeamsService {
  private readonly logger = new Logger(SyncTeamsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly apiFootball: ApiFootballService,
    private readonly apiMulti: ApiSportsMultiService,
  ) {}

  async syncAllTeams(): Promise<{ synced: number; errors: number }> {
    const [football, basketball, rugby] = await Promise.all([
      this.syncFootballTeams(),
      this.syncMultiSportTeams('basketball', BASKETBALL_SLUG_TO_ID),
      this.syncMultiSportTeams('rugby', RUGBY_SLUG_TO_ID),
    ]);
    return {
      synced: football.synced + basketball.synced + rugby.synced,
      errors: football.errors + basketball.errors + rugby.errors,
    };
  }

  // ─────────────────────────────────────────────────────────────────────────

  private async syncFootballTeams(): Promise<{ synced: number; errors: number }> {
    let synced = 0; let errors = 0;
    const sport = await this.prisma.sports.findUnique({ where: { slug: 'football' } });
    if (!sport) return { synced: 0, errors: 1 };

    const competitions = await this.prisma.competitions.findMany({
      where: { sport_id: sport.id, slug: { in: Object.keys(SLUG_TO_LEAGUE_ID) } },
      include: { seasons: { where: { is_active: true }, take: 1, orderBy: { start_date: 'desc' } } },
    });

    for (const comp of competitions) {
      const leagueId = SLUG_TO_LEAGUE_ID[comp.slug];
      if (!leagueId) continue;
      const year = comp.seasons[0]
        ? parseInt(comp.seasons[0].name.split('-')[0], 10)
        : new Date().getFullYear();

      try {
        let teams = await this.apiFootball.getTeams(leagueId, year);
        if (!teams?.length) teams = await this.apiFootball.getTeams(leagueId, year - 1);
        if (!teams?.length) continue;

        for (const t of teams) {
          const mapped = mapTeamToCompetitor(t.team, sport.id);
          await this.prisma.competitors.upsert({
            where: { sport_id_external_id: { sport_id: sport.id, external_id: mapped.externalId } },
            create: { id: randomUUID(), sport_id: mapped.sportId, name: mapped.name, short_name: mapped.shortName, logo_url: mapped.logoUrl, type: mapped.type, external_id: mapped.externalId },
            update: { name: mapped.name, short_name: mapped.shortName, logo_url: mapped.logoUrl },
          });
          synced++;
        }
        this.logger.log(`[football] ${comp.slug}: ${teams.length} teams`);
      } catch (e: any) { this.logger.error(`[football teams] ${comp.slug}: ${e.message}`); errors++; }
    }
    return { synced, errors };
  }

  private async syncMultiSportTeams(
    sportSlug: 'basketball' | 'rugby',
    slugToId: Record<string, number>,
  ): Promise<{ synced: number; errors: number }> {
    let synced = 0; let errors = 0;
    const sport = await this.prisma.sports.findUnique({ where: { slug: sportSlug } });
    if (!sport) return { synced: 0, errors: 1 };

    const competitions = await this.prisma.competitions.findMany({
      where: { sport_id: sport.id, slug: { in: Object.keys(slugToId) } },
      include: { seasons: { where: { is_active: true }, take: 1, orderBy: { start_date: 'desc' } } },
    });

    for (const comp of competitions) {
      const leagueId = slugToId[comp.slug];
      if (!leagueId || !comp.seasons[0]) continue;

      try {
        const teams = await this.apiMulti.getTeams(sportSlug, leagueId, comp.seasons[0].name);
        if (!teams.length) continue;

        for (const t of teams) {
          await this.prisma.competitors.upsert({
            where: { sport_id_external_id: { sport_id: sport.id, external_id: String(t.id) } },
            create: { id: randomUUID(), sport_id: sport.id, name: t.name, short_name: t.code, logo_url: t.logo || null, type: 'TEAM', external_id: String(t.id) },
            update: { name: t.name, short_name: t.code, logo_url: t.logo || null },
          });
          synced++;
        }
        this.logger.log(`[${sportSlug}] ${comp.slug}: ${teams.length} teams`);
      } catch (e: any) { this.logger.error(`[${sportSlug} teams] ${comp.slug}: ${e.message}`); errors++; }
    }
    return { synced, errors };
  }
}
