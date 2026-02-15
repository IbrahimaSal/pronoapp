import { Inject, Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  PREDICTION_REPOSITORY,
  PredictionRepositoryContract,
} from '../../domain/contracts/prediction.repository.contract';
import { Prediction } from '../../domain/entities/prediction.entity';
import { PredictionValidatorFactory } from '../../domain/validators/prediction-validator.factory';
import { PrismaService } from '../../../../prisma/prisma.service';

@Injectable()
export class CreatePredictionUseCase {
  constructor(
    @Inject(PREDICTION_REPOSITORY)
    private readonly predictionRepo: PredictionRepositoryContract,
    private readonly prisma: PrismaService,
  ) {}

  async execute(input: {
    userId: string;
    eventId: string;
    prediction: Record<string, any>;
  }): Promise<Prediction> {
    // 1. Load event with sport info
    const event = await this.prisma.events.findUnique({
      where: { id: input.eventId },
      include: {
        season: {
          include: {
            competition: {
              include: { sport: true },
            },
          },
        },
      },
    });

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    // 2. Check event status
    if (event.status !== 'SCHEDULED') {
      throw new BadRequestException('Can only predict on scheduled events');
    }

    // 3. Check event hasn't started
    if (new Date() >= event.starts_at) {
      throw new BadRequestException('Cannot predict after the event has started');
    }

    // 4. Validate prediction JSON by sport
    const sportSlug = event.season.competition.sport.slug;
    const validator = PredictionValidatorFactory.getValidator(sportSlug);

    if (!validator) {
      throw new BadRequestException(`No validator found for sport: ${sportSlug}`);
    }

    const validationResult = validator.validate(input.prediction);
    if (!validationResult.valid) {
      throw new BadRequestException(validationResult.errors.join('; '));
    }

    // 5. Snapshot odds
    const oddsSnapshot = event.odds as Record<string, any> | null;

    // 6. Upsert prediction
    const prediction = Prediction.create({
      id: randomUUID(),
      userId: input.userId,
      eventId: input.eventId,
      prediction: input.prediction,
      oddsSnapshot: oddsSnapshot ?? undefined,
    });

    return this.predictionRepo.upsert(prediction);
  }
}
