import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { SEED_SCORING_RULES } from './seed-scoring-rules';
import { SEED_BADGES } from './seed-badges';
import { SEED_GLOBAL_SETTINGS } from './seed-global-settings';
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
    await this.seedGlobalSettings();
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
          min_points: rule.minPoints,
          max_points: rule.maxPoints,
          evaluator: rule.evaluator,
          evaluator_config: (rule.evaluatorConfig ?? null) as any,
          requires_input: rule.requiresInput ?? false,
          input_type: rule.inputType ?? null,
          is_default: rule.isDefault ?? true,
          is_enabled: true,
          display_order: rule.displayOrder,
        },
        update: {
          label: rule.label,
          description: rule.description,
          category: rule.category,
          default_points: rule.defaultPoints,
          min_points: rule.minPoints,
          max_points: rule.maxPoints,
          evaluator: rule.evaluator,
          evaluator_config: (rule.evaluatorConfig ?? null) as any,
          requires_input: rule.requiresInput ?? false,
          input_type: rule.inputType ?? null,
          is_default: rule.isDefault ?? true,
          ...(rule.isEnabled !== undefined ? { is_enabled: rule.isEnabled } : {}),
          sport_slug: rule.sportSlug ?? null,
          display_order: rule.displayOrder,
        },
      });
    }
    this.logger.log(`Seeded ${SEED_SCORING_RULES.length} scoring rules`);
  }

  private async seedGlobalSettings() {
    for (const setting of SEED_GLOBAL_SETTINGS) {
      await this.prisma.global_settings.upsert({
        where: { key: setting.key },
        create: {
          id: randomUUID(),
          key: setting.key,
          value: setting.value as any,
          label: setting.label,
          description: setting.description,
          category: setting.category,
          value_type: setting.valueType,
          min_value: setting.minValue !== undefined ? (setting.minValue as any) : null,
          max_value: setting.maxValue !== undefined ? (setting.maxValue as any) : null,
          options: setting.options !== undefined ? (setting.options as any) : null,
          is_public: setting.isPublic,
        },
        update: {
          label: setting.label,
          description: setting.description,
          category: setting.category,
          value_type: setting.valueType,
          min_value: setting.minValue !== undefined ? (setting.minValue as any) : null,
          max_value: setting.maxValue !== undefined ? (setting.maxValue as any) : null,
          options: setting.options !== undefined ? (setting.options as any) : null,
          is_public: setting.isPublic,
        },
      });
    }
    this.logger.log(`Seeded ${SEED_GLOBAL_SETTINGS.length} global settings`);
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
