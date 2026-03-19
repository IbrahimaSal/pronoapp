import { ScoringRule } from '../entities/scoring-rule.entity';

export interface ScoringRuleRepositoryContract {
  findBySportSlug(sportId: string | null): Promise<ScoringRule[]>;
  findApplicableRules(sportId: string): Promise<ScoringRule[]>;
  findAll(): Promise<ScoringRule[]>;
}

export const SCORING_RULE_REPOSITORY = Symbol('SCORING_RULE_REPOSITORY');
