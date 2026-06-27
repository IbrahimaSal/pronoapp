import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { PredictionsModule } from '../predictions/predictions.module';
import { LeaguesController } from './presentation/leagues.controller';
import { LeaguesService } from './application/leagues.service';
import { LeaguePrismaRepository } from './infrastructure/league.prisma.repository';
import { LEAGUE_REPOSITORY } from './domain/contracts/league.repository.contract';

@Module({
  imports: [PrismaModule, PredictionsModule],
  controllers: [LeaguesController],
  providers: [
    LeaguesService,
    {
      provide: LEAGUE_REPOSITORY,
      useClass: LeaguePrismaRepository,
    },
  ],
  exports: [LeaguesService, LEAGUE_REPOSITORY],
})
export class LeaguesModule {}
