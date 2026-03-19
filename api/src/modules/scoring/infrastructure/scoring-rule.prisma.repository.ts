import { Injectable } from '@nestjs/common';
import { ScoringRuleRepositoryContract } from '../domain/contracts/scoring-rule.repository.contract';
import { ScoringRule } from '../domain/entities/scoring-rule.entity';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class ScoringRulePrismaRepository implements ScoringRuleRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  async findBySportSlug(sportSlug: string | null): Promise<ScoringRule[]> {
    const rules = await this.prisma.scoring_rules.findMany({
      where: { sport_slug: sportSlug },
    });
    return rules.map(ScoringRule.fromPersistence);
  }

  async findApplicableRules(sportSlug: string): Promise<ScoringRule[]> {
    const rules = await this.prisma.scoring_rules.findMany({
      where: {
        OR: [{ sport_slug: sportSlug }, { sport_slug: null }],
      },
    });
    return rules.map(ScoringRule.fromPersistence);
  }

  async findAll(): Promise<ScoringRule[]> {
    const rules = await this.prisma.scoring_rules.findMany();
    return rules.map(ScoringRule.fromPersistence);
  }
}
