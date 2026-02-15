import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { SportsController } from './presentation/sports.controller';
import { SportsService } from './application/sports.service';
import { SportPrismaRepository } from './infrastructure/sport.prisma.repository';
import { SPORT_REPOSITORY } from './domain/contracts/sport.repository.contract';

@Module({
  imports: [PrismaModule],
  controllers: [SportsController],
  providers: [
    SportsService,
    {
      provide: SPORT_REPOSITORY,
      useClass: SportPrismaRepository,
    },
  ],
  exports: [SPORT_REPOSITORY, SportsService],
})
export class SportsModule {}
