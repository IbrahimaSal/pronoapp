import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { SEED_SCORING_RULES } from './seed-scoring-rules';
import { SEED_BADGES } from './seed-badges';
import { randomUUID } from 'crypto';

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async onApplicationBootstrap() {
    const nodeEnv = this.configService.get<string>('NODE_ENV', 'development');
    if (nodeEnv !== 'production') {
      await this.seed();
    }
  }

  async seed() {
    this.logger.log('Starting seed...');
    await this.seedScoringRules();
    await this.seedBadges();
    this.logger.log('Seed completed');
  }

  private async seedScoringRules() {
    for (const rule of SEED_SCORING_RULES) {
      await this.prisma.scoring_rules.upsert({
        where: { key: rule.key },
        create: {
          id: randomUUID(),
          sport_slug: rule.sportSlug ?? null,
          key: rule.key,
          label: rule.label,
          description: rule.description,
          category: rule.category,
          default_points: rule.defaultPoints,
          evaluator: rule.evaluator,
          is_default: true,
        },
        update: {
          label: rule.label,
          description: rule.description,
          category: rule.category,
          default_points: rule.defaultPoints,
          evaluator: rule.evaluator,
          sport_slug: rule.sportSlug ?? null,
        },
      });
    }
    this.logger.log(`Seeded ${SEED_SCORING_RULES.length} scoring rules`);
  }

  private async seedBadges() {
    for (const badge of SEED_BADGES) {
      const existing = await this.prisma.badges.findUnique({ where: { name: badge.name } });
      if (!existing) {
        await this.prisma.badges.create({
          data: {
            id: randomUUID(),
            name: badge.name,
            description: badge.description,
            icon_url: badge.iconUrl,
            sport_slug: badge.sportSlug ?? null,
            condition: badge.condition,
            rarity: badge.rarity,
          },
        });
      }
    }
    this.logger.log(`Seeded ${SEED_BADGES.length} badges`);
  }
}
