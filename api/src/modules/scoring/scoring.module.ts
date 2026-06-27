import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { ScoringService } from './application/scoring.service';
import { CalculatePointsForEventUseCase } from './application/use-cases/calculate-points-for-event.use-case';
import { CalculateLivePointsUseCase } from './application/use-cases/calculate-live-points.use-case';
import { ScoringRulePrismaRepository } from './infrastructure/scoring-rule.prisma.repository';
import { SCORING_RULE_REPOSITORY } from './domain/contracts/scoring-rule.repository.contract';
import { ScoringController } from './presentation/scoring.controller';
import { GamificationModule } from '../gamification/gamification.module';

@Module({
  imports: [PrismaModule, GamificationModule],
  controllers: [ScoringController],
  providers: [
    ScoringService,
    CalculatePointsForEventUseCase,
    CalculateLivePointsUseCase,
    {
      provide: SCORING_RULE_REPOSITORY,
      useClass: ScoringRulePrismaRepository,
    },
  ],
  exports: [ScoringService, SCORING_RULE_REPOSITORY],
})
export class ScoringModule {}
