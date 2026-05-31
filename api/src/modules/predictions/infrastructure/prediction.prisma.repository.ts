import { Injectable } from '@nestjs/common';
import { PredictionRepositoryContract } from '../domain/contracts/prediction.repository.contract';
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

  async countByLeague(leagueId: string): Promise<number> {
    return this.prisma.predictions.count({ where: { league_id: leagueId } });
  }
}
