import { Injectable } from '@nestjs/common';
import {
  LeagueRepositoryContract,
  LeagueMemberWithUser,
  LeagueCompetitionWithDetails,
  AvailableCompetition,
  LeagueRuleView,
} from '../domain/contracts/league.repository.contract';
import { League } from '../domain/entities/league.entity';
import { LeagueMember } from '../domain/entities/league-member.entity';
import { findSupersededSeasonIds } from '../../events/domain/superseded-seasons';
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

  async getMemberRole(leagueId: string, userId: string): Promise<'ADMIN' | 'MEMBER' | null> {
    const member = await this.prisma.league_members.findUnique({
      where: { league_id_user_id: { league_id: leagueId, user_id: userId } },
      select: { role: true },
    });
    return (member?.role as 'ADMIN' | 'MEMBER') ?? null;
  }

  async getMemberCount(leagueId: string): Promise<number> {
    return this.prisma.league_members.count({ where: { league_id: leagueId } });
  }

  async inviteCodeExists(code: string): Promise<boolean> {
    const count = await this.prisma.leagues.count({ where: { invite_code: code } });
    return count > 0;
  }

  async addCompetitions(leagueId: string, competitionIds: string[]): Promise<void> {
    await this.prisma.league_competitions.createMany({
      data: competitionIds.map((competitionId) => ({
        league_id: leagueId,
        competition_id: competitionId,
      })),
      skipDuplicates: true,
    });
  }

  async removeAllCompetitions(leagueId: string): Promise<void> {
    await this.prisma.league_competitions.deleteMany({
      where: { league_id: leagueId },
    });
  }

  async findCompetitions(leagueId: string): Promise<LeagueCompetitionWithDetails[]> {
    const rows = await this.prisma.league_competitions.findMany({
      where: { league_id: leagueId },
      include: {
        competition: {
          include: {
            sport: { select: { slug: true } },
          },
        },
      },
    });

    return rows.map((r) => ({
      id: r.id,
      competitionId: r.competition_id,
      competition: {
        id: r.competition.id,
        name: r.competition.name,
        country: r.competition.country ?? null,
        logoUrl: r.competition.logo_url ?? null,
        sport: { slug: r.competition.sport.slug.toLowerCase() },
      },
    }));
  }

  async findAvailableCompetitions(): Promise<AvailableCompetition[]> {
    const rows = await this.prisma.dsCompetition.findMany({
      where: { is_active: true, is_live_tracked: true },
      include: { sport: { select: { slug: true } }, _count: { select: { fixtures: true } } },
      orderBy: [{ sport: { slug: 'asc' } }, { name: 'asc' }],
    });
    const superseded = findSupersededSeasonIds(
      rows.map((r) => ({
        id: r.id,
        externalId: r.external_id,
        sportSlug: r.sport.slug,
        seasonYear: r.season_year,
        fixtureCount: r._count.fixtures,
      })),
    );
    return rows.filter((r) => !superseded.has(r.id)).map((r) => ({
      id: r.id,
      name: r.name,
      country: r.country ?? null,
      logoUrl: r.logo_url ?? null,
      sportSlug: r.sport.slug.toLowerCase(),
    }));
  }

  async delete(id: string): Promise<void> {
    await this.prisma.league_rules.deleteMany({ where: { league_id: id } });
    await this.prisma.league_competitions.deleteMany({ where: { league_id: id } });
    await this.prisma.league_members.deleteMany({ where: { league_id: id } });
    await this.prisma.leagues.delete({ where: { id } });
  }

  private async loadGlobalRules() {
    return this.prisma.scoring_rules.findMany({
      orderBy: [{ sport_slug: 'asc' }, { display_order: 'asc' }],
    });
  }

  private toRuleView(rule: { id: string; key: string; label: string; category: string; sport_slug: string | null; is_enabled: boolean; default_points: number; min_points: number; max_points: number }, override: { points: number | null; is_active: boolean } | null): LeagueRuleView {
    return {
      ruleId: rule.id,
      key: rule.key,
      label: rule.label,
      category: rule.category,
      sportSlug: rule.sport_slug ?? null,
      isEnabledGlobally: rule.is_enabled,
      defaultPoints: rule.default_points,
      minPoints: rule.min_points,
      maxPoints: rule.max_points,
      overridePoints: override?.points ?? null,
      overrideIsActive: override ? override.is_active : null,
      effectivePoints: override?.points ?? rule.default_points,
      effectiveIsActive: override ? override.is_active : rule.is_enabled,
    };
  }

  async getGlobalRules(): Promise<LeagueRuleView[]> {
    const rules = await this.loadGlobalRules();
    return rules.map((r) => this.toRuleView(r, null));
  }

  async getLeagueRules(leagueId: string): Promise<LeagueRuleView[]> {
    const [globalRules, overrides] = await Promise.all([
      this.loadGlobalRules(),
      this.prisma.league_rules.findMany({ where: { league_id: leagueId } }),
    ]);

    const overrideMap = new Map(overrides.map((o) => [o.rule_id, o]));
    return globalRules.map((rule) => this.toRuleView(rule, overrideMap.get(rule.id) ?? null));
  }

  async upsertLeagueRules(
    leagueId: string,
    rules: Array<{ ruleId: string; points: number | null; isActive: boolean | null }>,
  ): Promise<void> {
    for (const rule of rules) {
      if (rule.points === null && rule.isActive === null) {
        await this.prisma.league_rules.deleteMany({
          where: { league_id: leagueId, rule_id: rule.ruleId },
        });
      } else {
        await this.prisma.league_rules.upsert({
          where: { league_id_rule_id: { league_id: leagueId, rule_id: rule.ruleId } },
          update: {
            ...(rule.points !== null && { points: rule.points }),
            ...(rule.isActive !== null && { is_active: rule.isActive }),
          },
          create: {
            league_id: leagueId,
            rule_id: rule.ruleId,
            points: rule.points,
            is_active: rule.isActive ?? true,
          },
        });
      }
    }
  }
}
