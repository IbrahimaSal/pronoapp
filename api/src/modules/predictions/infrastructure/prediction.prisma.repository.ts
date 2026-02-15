import { Injectable } from '@nestjs/common';
import { PredictionRepositoryContract } from '../domain/contracts/prediction.repository.contract';
import { Prediction } from '../domain/entities/prediction.entity';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class PredictionPrismaRepository implements PredictionRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  async upsert(prediction: Prediction): Promise<Prediction> {
    const upserted = await this.prisma.predictions.upsert({
      where: {
        user_id_event_id: {
          user_id: prediction.userId,
          event_id: prediction.eventId,
        },
      },
      create: {
        id: prediction.id,
        user_id: prediction.userId,
        event_id: prediction.eventId,
        prediction: prediction.prediction,
        odds_snapshot: prediction.oddsSnapshot ?? undefined,
      },
      update: {
        prediction: prediction.prediction,
        odds_snapshot: prediction.oddsSnapshot ?? undefined,
      },
    });
    return Prediction.fromPersistence(upserted);
  }

  async findByUserAndEvent(userId: string, eventId: string): Promise<Prediction | null> {
    const pred = await this.prisma.predictions.findUnique({
      where: { user_id_event_id: { user_id: userId, event_id: eventId } },
    });
    return pred ? Prediction.fromPersistence(pred) : null;
  }

  async findByUser(
    userId: string,
    filters?: { eventId?: string; seasonId?: string },
  ): Promise<Prediction[]> {
    const preds = await this.prisma.predictions.findMany({
      where: {
        user_id: userId,
        ...(filters?.eventId && { event_id: filters.eventId }),
        ...(filters?.seasonId && {
          event: { season_id: filters.seasonId },
        }),
      },
      orderBy: { created_at: 'desc' },
    });
    return preds.map(Prediction.fromPersistence);
  }

  async findByEvent(eventId: string): Promise<Prediction[]> {
    const preds = await this.prisma.predictions.findMany({
      where: { event_id: eventId },
    });
    return preds.map(Prediction.fromPersistence);
  }
}
