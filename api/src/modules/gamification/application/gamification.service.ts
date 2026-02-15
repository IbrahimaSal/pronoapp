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

  async getAllBadges() {
    const badges = await this.prisma.badges.findMany({
      orderBy: { rarity: 'asc' },
    });
    return badges.map((b) => Badge.fromPersistence(b).toJSON());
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
}
