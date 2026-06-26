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
}
