import { Injectable } from '@nestjs/common';
import { RuleCategory } from '@prisma/client';
import { ScoringRuleRepositoryContract } from '../domain/contracts/scoring-rule.repository.contract';
import { ScoringRule } from '../domain/entities/scoring-rule.entity';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class ScoringRulePrismaRepository implements ScoringRuleRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  async findApplicableRules(sportSlug: string): Promise<ScoringRule[]> {
    const rules = await this.prisma.scoring_rules.findMany({
      where: {
        is_enabled: true,
        OR: [{ sport_slug: sportSlug }, { sport_slug: null }],
      },
      orderBy: [{ category: 'asc' }, { display_order: 'asc' }],
    });
    return rules.map(ScoringRule.fromPersistence);
  }

  async findAll(): Promise<ScoringRule[]> {
    const rules = await this.prisma.scoring_rules.findMany({
      orderBy: [{ category: 'asc' }, { display_order: 'asc' }],
    });
    return rules.map(ScoringRule.fromPersistence);
  }

  async findBySport(sportSlug?: string): Promise<Record<RuleCategory, ScoringRule[]>> {
    const rules = await this.prisma.scoring_rules.findMany({
      where: {
        is_enabled: true,
        sport_slug: sportSlug ?? undefined,
      },
      orderBy: [{ category: 'asc' }, { display_order: 'asc' }],
    });

    const grouped = {} as Record<RuleCategory, ScoringRule[]>;
    for (const rule of rules) {
      const entity = ScoringRule.fromPersistence(rule);
      if (!grouped[rule.category]) grouped[rule.category] = [];
      grouped[rule.category].push(entity);
    }
    return grouped;
  }
}
