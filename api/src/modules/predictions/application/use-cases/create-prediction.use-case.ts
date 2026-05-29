import { Inject, Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  PREDICTION_REPOSITORY,
  PredictionRepositoryContract,
} from '../../domain/contracts/prediction.repository.contract';
import { Prediction } from '../../domain/entities/prediction.entity';
import { PredictionValidatorFactory } from '../../domain/validators/prediction-validator.factory';
import { PrismaService } from '../../../../prisma/prisma.service';
import { computeOddsMultiplier } from '../../../scoring/domain/evaluators/compute-odds-multiplier';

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
    oddsHome?: number;
    oddsDraw?: number;
    oddsAway?: number;
  }): Promise<Prediction> {
    const fixture = await this.prisma.dsFixture.findUnique({
      where: { id: input.fixtureId },
      include: { competition: { include: { sport: true } } },
    });

    if (!fixture) throw new NotFoundException('Fixture not found');
    if (fixture.status !== 'SCHEDULED') throw new BadRequestException('Can only predict on scheduled fixtures');
    if (new Date() >= fixture.scheduled_at) throw new BadRequestException('Cannot predict after the fixture has started');

    const sportSlug = fixture.competition.sport.slug.toLowerCase();
    const validator = PredictionValidatorFactory.getValidator(sportSlug);
    if (!validator) throw new BadRequestException(`No validator found for sport: ${sportSlug}`);

    const validationResult = validator.validate(input.prediction);
    if (!validationResult.valid) throw new BadRequestException(validationResult.errors.join('; '));

    const { oddsHome, oddsDraw, oddsAway } = input;
    const predictedOutcome = this.predictedOutcome(sportSlug, input.prediction);
    const predictedOdds = predictedOutcome === 'home' ? oddsHome : predictedOutcome === 'away' ? oddsAway : oddsDraw;
    const oddsMultiplier = computeOddsMultiplier(predictedOdds ?? null, predictedOutcome === 'draw');

    const prediction = Prediction.create({
      id: randomUUID(),
      userId: input.userId,
      fixtureId: input.fixtureId,
      leagueId: input.leagueId,
      prediction: input.prediction,
      oddsHome: oddsHome ?? null,
      oddsDraw: oddsDraw ?? null,
      oddsAway: oddsAway ?? null,
      oddsMultiplier,
      submittedAt: new Date(),
    });

    return this.predictionRepo.upsert(prediction);
  }

  private predictedOutcome(sportSlug: string, prediction: Record<string, any>): 'home' | 'away' | 'draw' {
    if (sportSlug === 'tennis') return prediction.winner ?? 'home';
    const home = prediction.homeScore as number;
    const away = prediction.awayScore as number;
    if (home > away) return 'home';
    if (away > home) return 'away';
    return 'draw';
  }
}
