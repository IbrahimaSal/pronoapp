import { RuleCategory } from '@prisma/client';
import { ScoringRule } from '../entities/scoring-rule.entity';

export interface ScoringRuleRepositoryContract {
  findApplicableRules(sportSlug: string): Promise<ScoringRule[]>;
  findAll(): Promise<ScoringRule[]>;
  findBySport(sportSlug?: string): Promise<Record<RuleCategory, ScoringRule[]>>;
}

export const SCORING_RULE_REPOSITORY = Symbol('SCORING_RULE_REPOSITORY');
