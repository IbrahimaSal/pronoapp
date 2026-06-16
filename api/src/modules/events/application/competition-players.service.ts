import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { PrismaService } from '../../../prisma/prisma.service';

export interface CompetitionPlayer {
  name: string;
  teamName: string;
  number: string | null;
  position: string | null;
}

const SPORT_PATHS: Record<string, string> = {
  FOOTBALL:   'football',
  BASKETBALL: 'basketball',
  TENNIS:     'tennis',
};

@Injectable()
export class CompetitionPlayersService {
  private readonly logger = new Logger(CompetitionPlayersService.name);
  private readonly baseUrl = 'https://apiv2.allsportsapi.com';

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  private apiKeyFor(sportSlug: string): string {
    return sportSlug === 'FOOTBALL'
      ? this.config.get<string>('FOOTBALL_ALL_SPORT_API_KEY', '')
      : this.config.get<string>('ALLSPORTS_API_KEY', '');
  }

  async getPlayersForCompetition(competitionId: string): Promise<CompetitionPlayer[]> {
    const comp = await this.prisma.dsCompetition.findUnique({
      where: { id: competitionId },
      include: { sport: true },
    });
    if (!comp) throw new NotFoundException('Competition not found');

    const sportSlug = comp.sport.slug as string;
    const path = SPORT_PATHS[sportSlug] ?? 'football';
    const url = `${this.baseUrl}/${path}/`;

    try {
      const response = await firstValueFrom(
        this.http.get<any>(url, {
          params: {
            met: 'Teams',
            leagueId: comp.external_id,
            APIkey: this.apiKeyFor(sportSlug),
          },
        }),
      );

      const teams: any[] = response.data?.result ?? [];
      const players: CompetitionPlayer[] = [];

      for (const team of teams) {
        const teamName: string = team.team_name ?? '';
        for (const p of team.players ?? []) {
          const name: string = p.player_name ?? '';
          if (!name) continue;
          players.push({
            name,
            teamName,
            number: p.player_number ? String(p.player_number) : null,
            position: p.player_type ?? null,
          });
        }
      }

      return players;
    } catch (err) {
      this.logger.warn(`getPlayersForCompetition(${competitionId}): ${err.message}`);
      return [];
    }
  }
}
