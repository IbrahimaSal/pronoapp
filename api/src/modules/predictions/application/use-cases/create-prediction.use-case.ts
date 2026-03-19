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
    fixtureId: string;
    leagueId?: string;
    prediction: Record<string, any>;
  }): Promise<Prediction> {
    // 1. Load fixture with sport info
    const fixture = await this.prisma.dsFixture.findUnique({
      where: { id: input.fixtureId },
      include: { competition: { include: { sport: true } } },
    });

    if (!fixture) throw new NotFoundException('Fixture not found');
    if (fixture.status !== 'SCHEDULED') throw new BadRequestException('Can only predict on scheduled fixtures');
    if (new Date() >= fixture.scheduled_at) throw new BadRequestException('Cannot predict after the fixture has started');

    // 2. Validate prediction by sport
    const sportSlug = fixture.competition.sport.slug.toLowerCase();
    const validator = PredictionValidatorFactory.getValidator(sportSlug);
    if (!validator) throw new BadRequestException(`No validator found for sport: ${sportSlug}`);

    const validationResult = validator.validate(input.prediction);
    if (!validationResult.valid) throw new BadRequestException(validationResult.errors.join('; '));

    // 3. Upsert prediction
    const prediction = Prediction.create({
      id: randomUUID(),
      userId: input.userId,
      fixtureId: input.fixtureId,
      leagueId: input.leagueId,
      prediction: input.prediction,
    });

    return this.predictionRepo.upsert(prediction);
  }
}
