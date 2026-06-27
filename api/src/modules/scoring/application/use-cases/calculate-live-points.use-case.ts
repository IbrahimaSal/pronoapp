import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service';
import {
  SCORING_RULE_REPOSITORY,
  ScoringRuleRepositoryContract,
} from '../../domain/contracts/scoring-rule.repository.contract';
import { EvaluatorRegistry } from '../../domain/evaluators/evaluator.registry';
import { ScoringContext } from '../../domain/evaluators/evaluator.interface';

@Injectable()
export class CalculateLivePointsUseCase {
  private readonly logger = new Logger(CalculateLivePointsUseCase.name);
  private readonly registry = new EvaluatorRegistry();

  constructor(
    private readonly prisma: PrismaService,
    @Inject(SCORING_RULE_REPOSITORY)
    private readonly scoringRuleRepo: ScoringRuleRepositoryContract,
  ) {}

  async execute(fixtureId: string): Promise<{ predictionsUpdated: number }> {
    const fixture = await this.prisma.dsFixture.findUnique({
      where: { id: fixtureId },
      include: { competition: { include: { sport: true } } },
    });

    if (!fixture) throw new NotFoundException('Fixture not found');
    if (fixture.status !== 'LIVE') return { predictionsUpdated: 0 };

    const sportSlug = fixture.competition.sport.slug.toLowerCase();
    const result = {
      homeScore: fixture.home_score ?? 0,
      awayScore: fixture.away_score ?? 0,
    };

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
      where: { fixture_id: fixtureId, scoring_status: 'PENDING' },
    });

    if (predictions.length === 0) return { predictionsUpdated: 0 };

    let predictionsUpdated = 0;

    for (const prediction of predictions) {
      const predictionData = prediction.prediction as Record<string, any>;
      const multiplier = Number(prediction.odds_multiplier ?? 1.0);
      const ctx: ScoringContext = { prediction: predictionData, result, odds: null, sportSlug };
      const breakdown: { ruleKey: string; label: string; points: number; satisfied: boolean }[] = [];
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

      const pointsLive = Math.max(pointsFloor, Math.round(pointsBase * multiplier) - pointsPenalty);

      await this.prisma.predictions.update({
        where: { id: prediction.id },
        data: { points_live: pointsLive, breakdown: breakdown as any },
      });

      predictionsUpdated++;
    }

    this.logger.log(`Live points updated for ${predictionsUpdated} predictions on fixture ${fixtureId}`);
    return { predictionsUpdated };
  }

  private async loadPointsFloor(): Promise<number> {
    const setting = await this.prisma.global_settings.findUnique({
      where: { key: 'scoring.points_floor' },
    });
    return setting ? (setting.value as number) : 0;
  }
}
