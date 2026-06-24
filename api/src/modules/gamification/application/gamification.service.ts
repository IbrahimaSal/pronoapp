import { Injectable } from '@nestjs/common';
import { RankingScope } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import { Badge } from '../domain/entities/badge.entity';
import { Ranking } from '../domain/entities/ranking.entity';

@Injectable()
export class GamificationService {
  constructor(private readonly prisma: PrismaService) {}

  async getLeaderboard(
    scope: RankingScope,
    scopeId?: string,
    page = 1,
    limit = 50,
  ) {
    const rankings = await this.prisma.rankings.findMany({
      where: {
        scope,
        ...(scopeId ? { scope_id: scopeId } : { scope_id: null }),
      },
      include: {
        user: {
          select: { id: true, username: true, avatar_url: true, level: true },
        },
      },
      orderBy: { total_points: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return rankings.map((r) => ({
      ...Ranking.fromPersistence(r).toJSON(),
      user: {
        id: r.user.id,
        username: r.user.username,
        avatarUrl: r.user.avatar_url,
        level: r.user.level,
      },
    }));
  }

  private isV1Visible(sportSlug: string | null): boolean {
    if (!sportSlug) return true;
    return sportSlug === 'football';
  }

  async getAllBadges() {
    const badges = await this.prisma.badges.findMany({
      where: { is_active: true },
      orderBy: { rarity: 'asc' },
    });
    return badges.map((b) => ({ ...Badge.fromPersistence(b).toJSON(), isV1Visible: this.isV1Visible(b.sport_slug) }));
  }

  async getMyBadges(userId: string) {
    const userBadges = await this.prisma.user_badges.findMany({
      where: { user_id: userId },
      include: { badge: true },
      orderBy: { unlocked_at: 'desc' },
    });

    return userBadges.map((ub) => ({
      ...Badge.fromPersistence(ub.badge).toJSON(),
      unlockedAt: ub.unlocked_at,
    }));
  }

  async getAllBadgesWithStatus(userId: string) {
    const [badges, userBadges] = await Promise.all([
      this.prisma.badges.findMany({
        where: { is_active: true },
        orderBy: [{ rarity: 'asc' }, { name: 'asc' }],
      }),
      this.prisma.user_badges.findMany({ where: { user_id: userId } }),
    ]);

    const unlockMap = new Map(userBadges.map(ub => [ub.badge_id, ub.unlocked_at]));

    return badges.map(b => {
      const unlockedAt = unlockMap.get(b.id) ?? null;
      const badge = Badge.fromPersistence(b).toJSON();
      const isLegendary = b.rarity === 'LEGENDARY';
      return {
        ...badge,
        description: isLegendary && !unlockedAt ? '???' : badge.description,
        unlocked: unlockedAt !== null,
        unlockedAt,
        recentlyUnlocked: unlockedAt !== null && (Date.now() - unlockedAt.getTime()) < 86_400_000,
        isV1Visible: this.isV1Visible(b.sport_slug),
      };
    });
  }

  async getMyStats(userId: string) {
    const [user, globalRanking, badgeCount] = await Promise.all([
      this.prisma.users.findUnique({ where: { id: userId }, select: { xp: true, level: true } }),
      this.prisma.rankings.findFirst({
        where: { user_id: userId, scope: 'GLOBAL', scope_id: null },
        select: { predictions_count: true, correct_predictions: true },
      }),
      this.prisma.user_badges.count({ where: { user_id: userId } }),
    ]);

    const total = globalRanking?.predictions_count ?? 0;
    const correct = globalRanking?.correct_predictions ?? 0;

    const recent = await this.prisma.predictions.findMany({
      where: { user_id: userId, scoring_status: 'SCORED' },
      orderBy: { submitted_at: 'desc' },
      take: 50,
      select: { points_earned: true },
    });

    let streak = 0;
    for (const p of recent) {
      if ((p.points_earned ?? 0) > 0) streak++;
      else break;
    }

    return {
      xp: user?.xp ?? 0,
      level: user?.level ?? 1,
      streak,
      badgeCount,
      correctPredictions: correct,
      totalPredictions: total,
      correctPercent: total > 0 ? Math.round((correct / total) * 100) : 0,
    };
  }
}
