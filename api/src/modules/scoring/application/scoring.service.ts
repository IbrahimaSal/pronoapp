import { Inject, Injectable } from '@nestjs/common';
import {
  SCORING_RULE_REPOSITORY,
  ScoringRuleRepositoryContract,
} from '../domain/contracts/scoring-rule.repository.contract';
import { CalculatePointsForEventUseCase } from './use-cases/calculate-points-for-event.use-case';
import { CalculateLivePointsUseCase } from './use-cases/calculate-live-points.use-case';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class ScoringService {
  constructor(
    @Inject(SCORING_RULE_REPOSITORY)
    private readonly scoringRuleRepo: ScoringRuleRepositoryContract,
    private readonly calculatePointsUseCase: CalculatePointsForEventUseCase,
    private readonly calculateLivePointsUseCase: CalculateLivePointsUseCase,
    private readonly prisma: PrismaService,
  ) {}

  async getAllRules() {
    const rules = await this.scoringRuleRepo.findAll();
    return rules.map((r) => r.toJSON());
  }

  async getPublicSettings() {
    const settings = await this.prisma.global_settings.findMany({
      where: { is_public: true },
      orderBy: [{ category: 'asc' }, { key: 'asc' }],
    });
    return settings.map((s) => ({
      key: s.key,
      value: s.value,
      label: s.label,
      description: s.description,
      category: s.category,
      valueType: s.value_type,
      minValue: s.min_value,
      maxValue: s.max_value,
      options: s.options,
    }));
  }

  async calculatePointsForEvent(eventId: string) {
    return this.calculatePointsUseCase.execute(eventId);
  }

  async calculateLivePointsForEvent(fixtureId: string) {
    return this.calculateLivePointsUseCase.execute(fixtureId);
  }

  async recalculateAllRanks(): Promise<void> {
    const competitions = await this.prisma.rankings.findMany({
      where: { scope: 'COMPETITION' },
      select: { scope_id: true },
      distinct: ['scope_id'],
    });

    await this.recalculateRanks('GLOBAL', null);

    for (const { scope_id } of competitions) {
      if (scope_id) await this.recalculateRanks('COMPETITION', scope_id);
    }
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
