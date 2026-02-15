import { Injectable } from '@nestjs/common';
import {
  LeagueRepositoryContract,
  LeagueMemberWithUser,
  LeagueSeasonWithDetails,
} from '../domain/contracts/league.repository.contract';
import { League } from '../domain/entities/league.entity';
import { LeagueMember } from '../domain/entities/league-member.entity';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class LeaguePrismaRepository implements LeagueRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  async create(league: League): Promise<League> {
    const created = await this.prisma.leagues.create({
      data: {
        id: league.id,
        name: league.name,
        description: league.description,
        avatar_url: league.avatarUrl,
        type: league.type,
        creator_id: league.creatorId,
        invite_code: league.inviteCode,
        max_members: league.maxMembers,
        settings: league.settings,
        is_active: league.isActive,
      },
    });
    return League.fromPersistence(created);
  }

  async findById(id: string): Promise<League | null> {
    const league = await this.prisma.leagues.findUnique({ where: { id } });
    return league ? League.fromPersistence(league) : null;
  }

  async findByInviteCode(code: string): Promise<League | null> {
    const league = await this.prisma.leagues.findUnique({ where: { invite_code: code } });
    return league ? League.fromPersistence(league) : null;
  }

  async findByUserId(userId: string): Promise<League[]> {
    const memberships = await this.prisma.league_members.findMany({
      where: { user_id: userId },
      include: { league: true },
    });
    return memberships.map((m) => League.fromPersistence(m.league));
  }

  async addMember(data: {
    id: string;
    leagueId: string;
    userId: string;
    role: 'ADMIN' | 'MEMBER';
  }): Promise<LeagueMember> {
    const created = await this.prisma.league_members.create({
      data: {
        id: data.id,
        league_id: data.leagueId,
        user_id: data.userId,
        role: data.role,
      },
    });
    return LeagueMember.fromPersistence(created);
  }

  async removeMember(leagueId: string, userId: string): Promise<void> {
    await this.prisma.league_members.delete({
      where: { league_id_user_id: { league_id: leagueId, user_id: userId } },
    });
  }

  async findMembers(leagueId: string): Promise<LeagueMemberWithUser[]> {
    const members = await this.prisma.league_members.findMany({
      where: { league_id: leagueId },
      include: {
        user: {
          select: { id: true, username: true, avatar_url: true },
        },
      },
      orderBy: { total_points: 'desc' },
    });

    return members.map((m) => ({
      ...LeagueMember.fromPersistence(m).toJSON(),
      user: {
        id: m.user.id,
        username: m.user.username,
        avatarUrl: m.user.avatar_url,
      },
    }));
  }

  async isMember(leagueId: string, userId: string): Promise<boolean> {
    const count = await this.prisma.league_members.count({
      where: { league_id: leagueId, user_id: userId },
    });
    return count > 0;
  }

  async getMemberCount(leagueId: string): Promise<number> {
    return this.prisma.league_members.count({ where: { league_id: leagueId } });
  }

  async inviteCodeExists(code: string): Promise<boolean> {
    const count = await this.prisma.leagues.count({ where: { invite_code: code } });
    return count > 0;
  }

  async addSeasons(leagueId: string, seasonIds: string[]): Promise<void> {
    await this.prisma.league_seasons.createMany({
      data: seasonIds.map((seasonId) => ({
        league_id: leagueId,
        season_id: seasonId,
      })),
      skipDuplicates: true,
    });
  }

  async removeAllSeasons(leagueId: string): Promise<void> {
    await this.prisma.league_seasons.deleteMany({
      where: { league_id: leagueId },
    });
  }

  async findSeasons(leagueId: string): Promise<LeagueSeasonWithDetails[]> {
    const rows = await this.prisma.league_seasons.findMany({
      where: { league_id: leagueId },
      include: {
        season: {
          include: {
            competition: {
              include: {
                sport: true,
              },
            },
          },
        },
      },
    });

    return rows.map((r) => ({
      id: r.id,
      seasonId: r.season_id,
      season: {
        id: r.season.id,
        name: r.season.name,
        startDate: r.season.start_date,
        endDate: r.season.end_date,
        isActive: r.season.is_active,
        competition: {
          id: r.season.competition.id,
          name: r.season.competition.name,
          slug: r.season.competition.slug,
          logoUrl: r.season.competition.logo_url,
          sport: {
            id: r.season.competition.sport.id,
            name: r.season.competition.sport.name,
            slug: r.season.competition.sport.slug,
            icon: r.season.competition.sport.icon,
          },
        },
      },
    }));
  }

  async delete(id: string): Promise<void> {
    await this.prisma.league_rules.deleteMany({ where: { league_id: id } });
    await this.prisma.league_seasons.deleteMany({ where: { league_id: id } });
    await this.prisma.league_members.deleteMany({ where: { league_id: id } });
    await this.prisma.leagues.delete({ where: { id } });
  }
}
