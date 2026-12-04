import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  PredictionRepositoryContract,
  PredictionListItem,
  PaginatedPredictions,
} from '../domain/contracts/prediction.repository.contract';
import { Prediction } from '../domain/entities/prediction.entity';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class PredictionPrismaRepository implements PredictionRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  async upsert(prediction: Prediction): Promise<Prediction> {
    const existing = await this.prisma.predictions.findFirst({
      where: {
        user_id: prediction.userId,
        fixture_id: prediction.fixtureId,
        league_id: prediction.leagueId ?? null,
      },
    });

    const oddsFields = {
      odds_home: prediction.oddsHome ?? undefined,
      odds_draw: prediction.oddsDraw ?? undefined,
      odds_away: prediction.oddsAway ?? undefined,
      odds_multiplier: prediction.oddsMultiplier ?? undefined,
      submitted_at: prediction.submittedAt ?? new Date(),
    };

    if (existing) {
      const updated = await this.prisma.predictions.update({
        where: { id: existing.id },
        data: { prediction: prediction.prediction, ...oddsFields },
      });
      return Prediction.fromPersistence(updated);
    }

    const created = await this.prisma.predictions.create({
      data: {
        id: prediction.id,
        user_id: prediction.userId,
        fixture_id: prediction.fixtureId,
        league_id: prediction.leagueId ?? null,
        prediction: prediction.prediction,
        ...oddsFields,
      },
    });
    return Prediction.fromPersistence(created);
  }

  async findByUserAndFixture(userId: string, fixtureId: string, leagueId?: string): Promise<Prediction | null> {
    const pred = await this.prisma.predictions.findFirst({
      where: { user_id: userId, fixture_id: fixtureId, ...(leagueId && { league_id: leagueId }) },
    });
    return pred ? Prediction.fromPersistence(pred) : null;
  }

  async findByUser(userId: string, filters?: { fixtureId?: string }): Promise<Prediction[]> {
    const preds = await this.prisma.predictions.findMany({
      where: {
        user_id: userId,
        ...(filters?.fixtureId && { fixture_id: filters.fixtureId }),
      },
      orderBy: { created_at: 'desc' },
    });
    return preds.map(Prediction.fromPersistence);
  }

  async findByUserForFixtures(userId: string, fixtureIds: string[]): Promise<Prediction[]> {
    if (fixtureIds.length === 0) return [];
    const preds = await this.prisma.predictions.findMany({
      where: { user_id: userId, fixture_id: { in: fixtureIds } },
    });
    return preds.map(Prediction.fromPersistence);
  }

  async findByFixture(fixtureId: string): Promise<Prediction[]> {
    const preds = await this.prisma.predictions.findMany({
      where: { fixture_id: fixtureId },
    });
    return preds.map(Prediction.fromPersistence);
  }

  async findByUserPaginated(
    userId: string,
    filters: { sport?: string; scoringStatus?: string },
    page: number,
    pageSize: number,
  ): Promise<PaginatedPredictions> {
    const where: Prisma.predictionsWhereInput = { user_id: userId };

    if (filters.sport) {
      where.fixture = { competition: { sport: { slug: filters.sport.toUpperCase() as any } } };
    }
    if (filters.scoringStatus) {
      where.scoring_status = filters.scoringStatus.toUpperCase() as any;
    }

    const [preds, total] = await Promise.all([
      this.prisma.predictions.findMany({
        where,
        include: {
          fixture: {
            include: {
              competition: { include: { sport: true } },
            },
          },
        },
        orderBy: { submitted_at: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.predictions.count({ where }),
    ]);

    const items: PredictionListItem[] = preds.map((p) => ({
      id: p.id,
      predictionData: p.prediction as Record<string, any>,
      pointsEarned: p.points_earned,
      pointsLive: p.points_live,
      pointsBase: p.points_base,
      pointsBonusMatch: p.points_bonus_match,
      pointsMultiplier: Number(p.points_multiplier),
      pointsPenalty: p.points_penalty,
      scoringStatus: p.scoring_status,
      breakdown: p.breakdown as any[] | null,
      submittedAt: p.submitted_at,
      fixture: {
        id: p.fixture.id,
        homeTeam: p.fixture.home_name,
        awayTeam: p.fixture.away_name,
        scheduledAt: p.fixture.scheduled_at,
        status: p.fixture.status,
        homeScore: p.fixture.home_score,
        awayScore: p.fixture.away_score,
        competitionName: p.fixture.competition.name,
        sportSlug: p.fixture.competition.sport.slug.toLowerCase(),
      },
    }));

    return { items, total, page, pageSize };
  }

  async countLeaguePredictionsSince(leagueId: string, since: Date): Promise<number> {
    return this.prisma.predictions.count({
      where: {
        updated_at: { gte: since },
        user: { league_members: { some: { league_id: leagueId } } },
        fixture: { competition: { league_competitions: { some: { league_id: leagueId } } } },
      },
    });
  }
}
