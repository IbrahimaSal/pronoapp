import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service';
import {
  SCORING_RULE_REPOSITORY,
  ScoringRuleRepositoryContract,
} from '../../domain/contracts/scoring-rule.repository.contract';
import { EvaluatorRegistry } from '../../domain/evaluators/evaluator.registry';
import { ScoringContext } from '../../domain/evaluators/evaluator.interface';
import { BadgeUnlockService } from '../../../gamification/application/badge-unlock.service';

interface BreakdownEntry {
  ruleKey: string;
  label: string;
  points: number;
  satisfied: boolean;
}

@Injectable()
export class CalculatePointsForEventUseCase {
  private readonly logger = new Logger(CalculatePointsForEventUseCase.name);
  private readonly registry = new EvaluatorRegistry();

  constructor(
    private readonly prisma: PrismaService,
    @Inject(SCORING_RULE_REPOSITORY)
    private readonly scoringRuleRepo: ScoringRuleRepositoryContract,
    private readonly badgeUnlock: BadgeUnlockService,
  ) {}

  async execute(fixtureId: string): Promise<{ predictionsScored: number }> {
    const fixture = await this.prisma.dsFixture.findUnique({
      where: { id: fixtureId },
      include: {
        competition: { include: { sport: true } },
        scores: true,
      },
    });

    if (!fixture) throw new NotFoundException('Fixture not found');
    if (fixture.status !== 'FINISHED') throw new NotFoundException('Fixture is not finished');

    const sportSlug = fixture.competition.sport.slug.toLowerCase();
    const competitionId = fixture.competition_id;
    const result = this.buildResult(sportSlug, fixture);

    const pointsFloor = await this.loadPointsFloor();

    const allRules = await this.scoringRuleRepo.findApplicableRules(sportSlug);
    const baseRules = allRules.filter(r => r.category === 'BASE');
    const penaltyRules = allRules.filter(r => r.category === 'PENALTY');

    const ruleIds = allRules.map(r => r.id);
    const leagueRules = await this.prisma.league_rules.findMany({
      where: { rule_id: { in: ruleIds } },
    });
    const leagueRuleMap = new Map(leagueRules.map(lr => [`${lr.league_id}:${lr.rule_id}`, lr]));

    const predictions = await this.prisma.predictions.findMany({
      where: { fixture_id: fixtureId },
    });

    let predictionsScored = 0;

    for (const prediction of predictions) {
      const predictionData = prediction.prediction as Record<string, any>;
      const multiplier = Number(prediction.odds_multiplier ?? 1.0);
      const ctx: ScoringContext = { prediction: predictionData, result, odds: null, sportSlug };
      const breakdown: BreakdownEntry[] = [];
      let pointsBase = 0;
      let pointsPenalty = 0;

      for (const rule of baseRules) {
        const override = prediction.league_id ? leagueRuleMap.get(`${prediction.league_id}:${rule.id}`) : undefined;
        if (override && !override.is_active) continue;

        const evaluator = this.registry.get(rule.evaluator);
        if (!evaluator) continue;

        const pts = override?.points ?? rule.defaultPoints;
        const res = evaluator.evaluate(ctx, pts, rule.evaluatorConfig ?? undefined);

        breakdown.push({ ruleKey: rule.key, label: rule.label, points: res.points, satisfied: res.earned });
        if (res.earned) pointsBase += res.points;
      }

      for (const rule of penaltyRules) {
        const override = prediction.league_id ? leagueRuleMap.get(`${prediction.league_id}:${rule.id}`) : undefined;
        if (override && !override.is_active) continue;

        const evaluator = this.registry.get(rule.evaluator);
        if (!evaluator) continue;

        const pts = override?.points ?? rule.defaultPoints;
        const res = evaluator.evaluate(ctx, pts, rule.evaluatorConfig ?? undefined);

        breakdown.push({ ruleKey: rule.key, label: rule.label, points: res.points, satisfied: res.earned });
        if (res.earned) pointsPenalty += Math.abs(res.points);
      }

      const pointsEarned = Math.max(pointsFloor, Math.round(pointsBase * multiplier) - pointsPenalty);

      await this.prisma.predictions.update({
        where: { id: prediction.id },
        data: {
          points_base: pointsBase,
          points_multiplier: multiplier,
          points_penalty: pointsPenalty,
          points_earned: pointsEarned,
          breakdown: breakdown as any,
          scoring_status: 'SCORED',
        },
      });

      await this.updateRankings(prediction.user_id, pointsEarned, fixture.competition.sport.id, competitionId);

      this.badgeUnlock.evaluateAfterScoring({
        userId: prediction.user_id,
        fixtureId,
        sportSlug,
        points: pointsEarned,
        submittedAt: prediction.submitted_at,
        scheduledAt: fixture.scheduled_at,
      }).catch(err => this.logger.warn(`badge unlock error for ${prediction.user_id}: ${err.message}`));

      predictionsScored++;
    }

    await this.recalculateRanks('GLOBAL', null);
    await this.recalculateRanks('SPORT', fixture.competition.sport.id);
    await this.recalculateRanks('COMPETITION', competitionId);

    this.logger.log(`Scored ${predictionsScored} predictions for fixture ${fixtureId}`);
    return { predictionsScored };
  }

  private buildResult(sportSlug: string, fixture: any): Record<string, any> {
    const result: Record<string, any> = {
      homeScore: fixture.home_score ?? 0,
      awayScore: fixture.away_score ?? 0,
    };

    if (sportSlug === 'football') {
      const ht = fixture.scores?.find((s: any) => s.period === 'HT');
      if (ht) {
        result.htHomeScore = ht.home_score;
        result.htAwayScore = ht.away_score;
      }
    }

    if (sportSlug === 'basketball') {
      result.hasOt = fixture.scores?.some((s: any) => s.period === 'OT') ?? false;
    }

    if (sportSlug === 'tennis') {
      const sets: Array<{ home: number; away: number }> = (fixture.scores ?? [])
        .filter((s: any) => s.period?.startsWith('Set'))
        .sort((a: any, b: any) => a.period.localeCompare(b.period))
        .map((s: any) => ({ home: s.home_score, away: s.away_score }));

      result.sets = sets;
      result.totalSetsWon = {
        home: sets.filter(s => s.home > s.away).length,
        away: sets.filter(s => s.away > s.home).length,
      };
    }

    return result;
  }

  private async loadPointsFloor(): Promise<number> {
    const setting = await this.prisma.global_settings.findUnique({
      where: { key: 'scoring.points_floor' },
    });
    return setting ? (setting.value as number) : 0;
  }

  private async updateRankings(userId: string, points: number, sportId: string, seasonId: string): Promise<void> {
    const isCorrect = points > 0;
    const scopes: Array<{ scope: 'GLOBAL' | 'SPORT' | 'COMPETITION'; scopeId: string | null }> = [
      { scope: 'GLOBAL', scopeId: null },
      { scope: 'SPORT', scopeId: sportId },
      { scope: 'COMPETITION', scopeId: seasonId },
    ];

    for (const { scope, scopeId } of scopes) {
      await this.prisma.rankings.upsert({
        where: {
          user_id_scope_scope_id: { user_id: userId, scope, scope_id: scopeId ?? '' },
        },
        create: {
          id: crypto.randomUUID(),
          user_id: userId,
          scope,
          scope_id: scopeId,
          total_points: points,
          predictions_count: 1,
          correct_predictions: isCorrect ? 1 : 0,
        },
        update: {
          total_points: { increment: points },
          predictions_count: { increment: 1 },
          correct_predictions: { increment: isCorrect ? 1 : 0 },
        },
      });
    }

    await this.prisma.users.update({
      where: { id: userId },
      data: { xp: { increment: points } },
    });
  }

  private async recalculateRanks(scope: string, scopeId: string | null): Promise<void> {
    await this.prisma.$executeRaw`
      UPDATE rankings r
      SET rank = sub.new_rank
      FROM (
        SELECT id, ROW_NUMBER() OVER (ORDER BY total_points DESC) as new_rank
        FROM rankings
        WHERE scope = ${scope}::"RankingScope"
        AND (scope_id = ${scopeId} OR (${scopeId} IS NULL AND scope_id IS NULL))
      ) sub
      WHERE r.id = sub.id
    `;
  }
}
