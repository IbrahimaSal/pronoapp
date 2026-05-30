import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AdminScoringService {
  constructor(private readonly prisma: PrismaService) {}

  async listRules() {
    const [rules, leagueCounts] = await Promise.all([
      this.prisma.scoring_rules.findMany({
        orderBy: [{ category: 'asc' }, { display_order: 'asc' }],
      }),
      this.prisma.league_rules.groupBy({
        by: ['rule_id'],
        _count: { rule_id: true },
      }),
    ]);

    const countMap = new Map(leagueCounts.map((r) => [r.rule_id, r._count.rule_id]));

    return rules.map((r) => ({
      id: r.id,
      key: r.key,
      label: r.label,
      description: r.description,
      category: r.category,
      sportSlug: r.sport_slug,
      defaultPoints: r.default_points,
      minPoints: r.min_points,
      maxPoints: r.max_points,
      isEnabled: r.is_enabled,
      isDefault: r.is_default,
      leagueCount: countMap.get(r.id) ?? 0,
    }));
  }

  async patchRule(
    id: string,
    dto: { isEnabled?: boolean; defaultPoints?: number; isDefault?: boolean },
  ) {
    const rule = await this.prisma.scoring_rules.findUnique({ where: { id } });
    if (!rule) throw new NotFoundException('Rule not found');

    if (dto.defaultPoints !== undefined) {
      if (dto.defaultPoints < rule.min_points || dto.defaultPoints > rule.max_points) {
        throw new BadRequestException(
          `Points must be between ${rule.min_points} and ${rule.max_points}`,
        );
      }
    }

    await this.prisma.scoring_rules.update({
      where: { id },
      data: {
        ...(dto.isEnabled !== undefined && { is_enabled: dto.isEnabled }),
        ...(dto.defaultPoints !== undefined && { default_points: dto.defaultPoints }),
        ...(dto.isDefault !== undefined && { is_default: dto.isDefault }),
      },
    });
  }

  async getSettings() {
    const settings = await this.prisma.global_settings.findMany({
      orderBy: [{ category: 'asc' }, { key: 'asc' }],
      include: { updater: { select: { username: true } } },
    });

    return settings.map((s) => ({
      id: s.id,
      key: s.key,
      value: s.value,
      label: s.label,
      description: s.description,
      category: s.category,
      valueType: s.value_type,
      minValue: s.min_value,
      maxValue: s.max_value,
      options: s.options,
      isPublic: s.is_public,
      updatedAt: s.updated_at,
      updaterName: s.updater?.username ?? null,
    }));
  }

  async putSettings(userId: string, updates: { key: string; value: unknown }[]) {
    await Promise.all(
      updates.map((u) =>
        this.prisma.global_settings.update({
          where: { key: u.key },
          data: { value: u.value as any, updated_by: userId },
        }),
      ),
    );
    return this.getSettings();
  }
}
