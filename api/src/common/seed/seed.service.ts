import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { SEED_SPORTS } from './seed-sports';
import { SEED_SCORING_RULES } from './seed-scoring-rules';
import { SEED_BADGES } from './seed-badges';
import { SEED_COMPETITIONS } from './seed-competitions';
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
    await this.seedSports();
    await this.seedCompetitions();
    await this.seedScoringRules();
    await this.seedBadges();
    this.logger.log('Seed completed');
  }

  private async seedSports() {
    for (const sport of SEED_SPORTS) {
      await this.prisma.sports.upsert({
        where: { slug: sport.slug },
        create: { id: randomUUID(), ...sport },
        update: { name: sport.name, icon: sport.icon },
      });
    }
    this.logger.log(`Seeded ${SEED_SPORTS.length} sports`);
  }

  private async seedCompetitions() {
    for (const comp of SEED_COMPETITIONS) {
      const sport = await this.prisma.sports.findUnique({ where: { slug: comp.sportSlug } });
      if (!sport) continue;

      const competition = await this.prisma.competitions.upsert({
        where: { slug: comp.slug },
        create: { id: randomUUID(), sport_id: sport.id, name: comp.name, slug: comp.slug },
        update: { name: comp.name },
      });

      // Upsert active season — match on competition_id + name
      const existing = await this.prisma.seasons.findFirst({
        where: { competition_id: competition.id, name: comp.seasonName },
      });
      if (!existing) {
        // Deactivate any previous seasons for this competition before creating the new one
        await this.prisma.seasons.updateMany({
          where: { competition_id: competition.id },
          data: { is_active: false },
        });
        await this.prisma.seasons.create({
          data: {
            id: randomUUID(),
            competition_id: competition.id,
            name: comp.seasonName,
            start_date: comp.seasonStart,
            end_date: comp.seasonEnd,
            is_active: true,
          },
        });
      }
    }
    this.logger.log(`Seeded ${SEED_COMPETITIONS.length} competitions`);
  }

  private async seedScoringRules() {
    for (const rule of SEED_SCORING_RULES) {
      let sportId: string | null = null;

      if (rule.sportSlug) {
        const sport = await this.prisma.sports.findUnique({
          where: { slug: rule.sportSlug },
        });
        sportId = sport?.id ?? null;
      }

      await this.prisma.scoring_rules.upsert({
        where: { key: rule.key },
        create: {
          id: randomUUID(),
          sport_id: sportId,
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
          sport_id: sportId,
        },
      });
    }
    this.logger.log(`Seeded ${SEED_SCORING_RULES.length} scoring rules`);
  }

  private async seedBadges() {
    for (const badge of SEED_BADGES) {
      let sportId: string | null = null;

      if (badge.sportSlug) {
        const sport = await this.prisma.sports.findUnique({
          where: { slug: badge.sportSlug },
        });
        sportId = sport?.id ?? null;
      }

      const existing = await this.prisma.badges.findUnique({
        where: { name: badge.name },
      });

      if (!existing) {
        await this.prisma.badges.create({
          data: {
            id: randomUUID(),
            name: badge.name,
            description: badge.description,
            icon_url: badge.iconUrl,
            sport_id: sportId,
            condition: badge.condition,
            rarity: badge.rarity,
          },
        });
      }
    }
    this.logger.log(`Seeded ${SEED_BADGES.length} badges`);
  }
}
