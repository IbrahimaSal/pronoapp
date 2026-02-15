import { Inject, Injectable } from '@nestjs/common';
import {
  SCORING_RULE_REPOSITORY,
  ScoringRuleRepositoryContract,
} from '../domain/contracts/scoring-rule.repository.contract';
import { CalculatePointsForEventUseCase } from './use-cases/calculate-points-for-event.use-case';

@Injectable()
export class ScoringService {
  constructor(
    @Inject(SCORING_RULE_REPOSITORY)
    private readonly scoringRuleRepo: ScoringRuleRepositoryContract,
    private readonly calculatePointsUseCase: CalculatePointsForEventUseCase,
  ) {}

  async getAllRules() {
    const rules = await this.scoringRuleRepo.findAll();
    return rules.map((r) => r.toJSON());
  }

  async calculatePointsForEvent(eventId: string) {
    return this.calculatePointsUseCase.execute(eventId);
  }
}
