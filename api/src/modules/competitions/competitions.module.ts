import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { CompetitionsController } from './presentation/competitions.controller';
import { CompetitionsService } from './application/competitions.service';
import { CompetitionPrismaRepository } from './infrastructure/competition.prisma.repository';
import { SeasonPrismaRepository } from './infrastructure/season.prisma.repository';
import { COMPETITION_REPOSITORY } from './domain/contracts/competition.repository.contract';
import { SEASON_REPOSITORY } from './domain/contracts/season.repository.contract';

@Module({
  imports: [PrismaModule],
  controllers: [CompetitionsController],
  providers: [
    CompetitionsService,
    {
      provide: COMPETITION_REPOSITORY,
      useClass: CompetitionPrismaRepository,
    },
    {
      provide: SEASON_REPOSITORY,
      useClass: SeasonPrismaRepository,
    },
  ],
  exports: [COMPETITION_REPOSITORY, SEASON_REPOSITORY, CompetitionsService],
})
export class CompetitionsModule {}
