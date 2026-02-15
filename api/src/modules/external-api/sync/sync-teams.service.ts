import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { ApiFootballService } from '../api-football.service';
import {
  SLUG_TO_LEAGUE_ID,
  mapTeamToCompetitor,
} from '../mappers/api-football.mapper';
import { randomUUID } from 'crypto';

@Injectable()
export class SyncTeamsService {
  private readonly logger = new Logger(SyncTeamsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly apiFootball: ApiFootballService,
  ) {}

  async syncAllTeams(): Promise<{ synced: number; errors: number }> {
    let totalSynced = 0;
    let totalErrors = 0;

    // Get the football sport
    const footballSport = await this.prisma.sports.findUnique({
      where: { slug: 'football' },
    });

    if (!footballSport) {
      this.logger.error('Football sport not found in DB. Run seed first.');
      return { synced: 0, errors: 1 };
    }

    // Get all football competitions that have a league mapping
    const competitionSlugs = Object.keys(SLUG_TO_LEAGUE_ID);
    const competitions = await this.prisma.competitions.findMany({
      where: {
        sport_id: footballSport.id,
        slug: { in: competitionSlugs },
      },
      include: {
        seasons: {
          where: { is_active: true },
          take: 1,
          orderBy: { start_date: 'desc' },
        },
      },
    });

    for (const competition of competitions) {
      const leagueId = SLUG_TO_LEAGUE_ID[competition.slug];
      if (!leagueId) continue;

      // Determine the API-Football season year
      // API-Football indexes by the year the season starts (e.g., 2024 for 2024-2025)
      // Our DB may have future seasons, so we try current year first, then year-1 as fallback
      const activeSeason = competition.seasons[0];
      const parsedYear = activeSeason
        ? parseInt(activeSeason.name.split('-')[0], 10)
        : new Date().getFullYear();

      try {
        // Try parsed year first, fallback to year-1 if no results
        let teams = await this.apiFootball.getTeams(leagueId, parsedYear);
        if (!teams || teams.length === 0) {
          this.logger.log(`No teams for season ${parsedYear}, trying ${parsedYear - 1}...`);
          teams = await this.apiFootball.getTeams(leagueId, parsedYear - 1);
        }
        if (!teams || teams.length === 0) {
          this.logger.warn(`No teams returned for ${competition.slug} (league ${leagueId})`);
          continue;
        }

        for (const teamData of teams) {
          const mapped = mapTeamToCompetitor(teamData.team, footballSport.id);

          await this.prisma.competitors.upsert({
            where: {
              sport_id_external_id: {
                sport_id: footballSport.id,
                external_id: mapped.externalId,
              },
            },
            create: {
              id: randomUUID(),
              sport_id: mapped.sportId,
              name: mapped.name,
              short_name: mapped.shortName,
              logo_url: mapped.logoUrl,
              type: mapped.type,
              external_id: mapped.externalId,
            },
            update: {
              name: mapped.name,
              short_name: mapped.shortName,
              logo_url: mapped.logoUrl,
            },
          });
          totalSynced++;
        }

        this.logger.log(`Synced ${teams.length} teams for ${competition.slug}`);
      } catch (error) {
        this.logger.error(`Error syncing teams for ${competition.slug}`, error?.message || error);
        totalErrors++;
      }
    }

    return { synced: totalSynced, errors: totalErrors };
  }
}
