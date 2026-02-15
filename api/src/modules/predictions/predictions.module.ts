import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { PredictionsController } from './presentation/predictions.controller';
import { PredictionsService } from './application/predictions.service';
import { CreatePredictionUseCase } from './application/use-cases/create-prediction.use-case';
import { PredictionPrismaRepository } from './infrastructure/prediction.prisma.repository';
import { PREDICTION_REPOSITORY } from './domain/contracts/prediction.repository.contract';

@Module({
  imports: [PrismaModule],
  controllers: [PredictionsController],
  providers: [
    PredictionsService,
    CreatePredictionUseCase,
    {
      provide: PREDICTION_REPOSITORY,
      useClass: PredictionPrismaRepository,
    },
  ],
  exports: [PredictionsService, PREDICTION_REPOSITORY],
})
export class PredictionsModule {}
