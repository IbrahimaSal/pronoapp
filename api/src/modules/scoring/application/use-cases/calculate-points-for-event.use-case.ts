import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service';
import {
  SCORING_RULE_REPOSITORY,
  ScoringRuleRepositoryContract,
} from '../../domain/contracts/scoring-rule.repository.contract';
import { EvaluatorRegistry } from '../../domain/evaluators/evaluator.registry';
import { ScoringContext } from '../../domain/evaluators/evaluator.interface';

@Injectable()
export class CalculatePointsForEventUseCase {
  private readonly logger = new Logger(CalculatePointsForEventUseCase.name);
  private readonly registry = new EvaluatorRegistry();

  constructor(
    private readonly prisma: PrismaService,
    @Inject(SCORING_RULE_REPOSITORY)
    private readonly scoringRuleRepo: ScoringRuleRepositoryContract,
  ) {}

  async execute(eventId: string): Promise<{ predictionsScored: number }> {
    // 1. Load event with sport info
    const event = await this.prisma.events.findUnique({
      where: { id: eventId },
      include: {
        season: {
          include: {
            competition: {
              include: { sport: true },
            },
          },
        },
      },
    });

    if (!event) throw new NotFoundException('Event not found');
    if (!event.result) throw new NotFoundException('Event has no result');

    const sportId = event.season.competition.sport.id;
    const sportSlug = event.season.competition.sport.slug;
    const result = event.result as Record<string, any>;

    // 2. Load all predictions for this event
    const predictions = await this.prisma.predictions.findMany({
      where: { event_id: eventId },
    });

    // 3. Load applicable scoring rules (sport-specific + global)
    const rules = await this.scoringRuleRepo.findApplicableRules(sportId);

    // 4. Check league rule overrides (if applicable)
    const leagueRules = await this.prisma.league_rules.findMany({
      where: { rule_id: { in: rules.map((r) => r.id) } },
    });
    const leagueRuleMap = new Map(leagueRules.map((lr) => [`${lr.league_id}:${lr.rule_id}`, lr]));

    // 5. Score each prediction
    let predictionsScored = 0;

    for (const prediction of predictions) {
      const predictionData = prediction.prediction as Record<string, any>;
      const oddsSnapshot = prediction.odds_snapshot as Record<string, any> | null;

      const ctx: ScoringContext = {
        prediction: predictionData,
        result,
        odds: oddsSnapshot,
        sportSlug,
      };

      const breakdown: Record<string, any> = {};
      let totalPoints = 0;

      for (const rule of rules) {
        const evaluator = this.registry.get(rule.evaluator);
        if (!evaluator) continue;

        const points = rule.defaultPoints;
        const evalResult = evaluator.evaluate(ctx, points);

        if (evalResult.earned) {
          breakdown[rule.key] = {
            points: evalResult.points,
            detail: evalResult.detail,
          };
          totalPoints += evalResult.points;
        }
      }

      // 6. Persist scoring results
      await this.prisma.predictions.update({
        where: { id: prediction.id },
        data: {
          points_earned: totalPoints,
          breakdown,
        },
      });

      // 7. Update rankings (3 scopes)
      await this.updateRankings(
        prediction.user_id,
        totalPoints,
        sportId,
        event.season_id,
      );

      predictionsScored++;
    }

    // 8. Mark event as scored
    await this.prisma.events.update({
      where: { id: eventId },
      data: { points_calculated: true },
    });

    // 9. Recalculate ranks for all 3 scopes
    await this.recalculateRanks('GLOBAL', null);
    await this.recalculateRanks('SPORT', sportId);
    await this.recalculateRanks('COMPETITION', event.season_id);

    this.logger.log(`Scored ${predictionsScored} predictions for event ${eventId}`);

    return { predictionsScored };
  }

  private async updateRankings(
    userId: string,
    points: number,
    sportId: string,
    seasonId: string,
  ): Promise<void> {
    const isCorrect = points > 0;
    const scopes: Array<{ scope: 'GLOBAL' | 'SPORT' | 'COMPETITION'; scopeId: string | null }> = [
      { scope: 'GLOBAL', scopeId: null },
      { scope: 'SPORT', scopeId: sportId },
      { scope: 'COMPETITION', scopeId: seasonId },
    ];

    for (const { scope, scopeId } of scopes) {
      await this.prisma.rankings.upsert({
        where: {
          user_id_scope_scope_id: {
            user_id: userId,
            scope,
            scope_id: scopeId ?? '',
          },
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

    // Update user XP and level
    await this.prisma.users.update({
      where: { id: userId },
      data: {
        xp: { increment: points },
        level: this.calculateLevel(points),
      },
    });
  }

  private async recalculateRanks(scope: string, scopeId: string | null): Promise<void> {
    // Use raw SQL for ROW_NUMBER window function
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

  private calculateLevel(totalXp: number): number {
    const levels = [
      { level: 25, xp: 50000 },
      { level: 20, xp: 30000 },
      { level: 15, xp: 15000 },
      { level: 10, xp: 5000 },
      { level: 5, xp: 1000 },
      { level: 3, xp: 300 },
      { level: 2, xp: 100 },
    ];

    for (const { level, xp } of levels) {
      if (totalXp >= xp) return level;
    }
    return 1;
  }
}
