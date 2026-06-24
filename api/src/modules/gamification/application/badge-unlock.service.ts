import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

export interface ScoringContext {
  userId: string;
  fixtureId: string;
  sportSlug: string;
  points: number;
  submittedAt: Date | null;
  scheduledAt: Date;
}

const LEVEL_THRESHOLDS = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200, 4000, 5500, 7500, 10000];

function levelFromXp(xp: number): number {
  let level = 1;
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (xp >= LEVEL_THRESHOLDS[i]) level = i + 1;
    else break;
  }
  return level;
}

@Injectable()
export class BadgeUnlockService {
  constructor(private readonly prisma: PrismaService) {}

  async evaluateAfterScoring(ctx: ScoringContext): Promise<void> {
    await Promise.all([
      this.checkAndAwardBadges(ctx),
      this.syncLevel(ctx.userId),
    ]);
  }

  private async syncLevel(userId: string): Promise<void> {
    const user = await this.prisma.users.findUnique({ where: { id: userId }, select: { xp: true } });
    if (!user) return;
    const newLevel = levelFromXp(user.xp);
    await this.prisma.users.update({ where: { id: userId }, data: { level: newLevel } });
  }

  private async checkAndAwardBadges(ctx: ScoringContext): Promise<void> {
    const [badges, alreadyUnlocked] = await Promise.all([
      this.prisma.badges.findMany({ where: { is_active: true } }),
      this.prisma.user_badges.findMany({ where: { user_id: ctx.userId }, select: { badge_id: true } }),
    ]);

    const unlocked = new Set(alreadyUnlocked.map(ub => ub.badge_id));

    for (const badge of badges) {
      if (unlocked.has(badge.id)) continue;
      const condition = badge.condition as Record<string, any>;
      const earned = await this.evaluate(condition, ctx, badge.sport_slug);
      if (earned) {
        await this.prisma.user_badges.create({
          data: { user_id: ctx.userId, badge_id: badge.id, unlocked_at: new Date() },
        }).catch(() => {}); // ignore duplicate
      }
    }
  }

  private async evaluate(
    condition: Record<string, any>,
    ctx: ScoringContext,
    badgeSportSlug: string | null,
  ): Promise<boolean> {
    switch (condition.type) {
      case 'consecutive_exact_scores': {
        const threshold: number = condition.threshold ?? 3;
        const recent = await this.prisma.predictions.findMany({
          where: { user_id: ctx.userId, scoring_status: 'SCORED' },
          orderBy: { submitted_at: 'desc' },
          take: threshold + 5,
          select: { breakdown: true },
        });
        let streak = 0;
        for (const p of recent) {
          const bd = p.breakdown as Array<{ ruleKey: string; satisfied: boolean }> | null;
          const exact = bd?.some(r => r.ruleKey === 'exact_score' && r.satisfied) ?? false;
          if (exact) streak++;
          else break;
        }
        return streak >= threshold;
      }

      case 'early_bird': {
        if (!ctx.submittedAt) return false;
        const hours: number = condition.hours ?? 72;
        const diff = (ctx.scheduledAt.getTime() - ctx.submittedAt.getTime()) / 3_600_000;
        return diff >= hours;
      }

      case 'exact_score_count': {
        const threshold: number = condition.threshold ?? 10;
        const where: any = { user_id: ctx.userId, scoring_status: 'SCORED' };
        if (badgeSportSlug) {
          where.fixture = { competition: { sport: { slug: badgeSportSlug.toUpperCase() } } };
        }
        const predictions = await this.prisma.predictions.findMany({
          where,
          select: { breakdown: true },
        });
        const count = predictions.filter(p => {
          const bd = p.breakdown as Array<{ ruleKey: string; satisfied: boolean }> | null;
          return bd?.some(r => r.ruleKey === 'exact_score' && r.satisfied) ?? false;
        }).length;
        return count >= threshold;
      }

      case 'predictions_count': {
        const threshold: number = condition.threshold ?? 1;
        const count = await this.prisma.predictions.count({ where: { user_id: ctx.userId } });
        return count >= threshold;
      }

      case 'secret': {
        const threshold: number = condition.threshold ?? 100;
        const ranking = await this.prisma.rankings.findFirst({
          where: { user_id: ctx.userId, scope: 'GLOBAL', scope_id: null },
          select: { correct_predictions: true },
        });
        return (ranking?.correct_predictions ?? 0) >= threshold;
      }

      default:
        return false;
    }
  }
}
