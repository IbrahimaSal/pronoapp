import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { CompetitorsController } from './presentation/competitors.controller';
import { CompetitorsService } from './application/competitors.service';
import { CompetitorPrismaRepository } from './infrastructure/competitor.prisma.repository';
import { COMPETITOR_REPOSITORY } from './domain/contracts/competitor.repository.contract';

@Module({
  imports: [PrismaModule],
  controllers: [CompetitorsController],
  providers: [
    CompetitorsService,
    {
      provide: COMPETITOR_REPOSITORY,
      useClass: CompetitorPrismaRepository,
    },
  ],
  exports: [COMPETITOR_REPOSITORY, CompetitorsService],
})
export class CompetitorsModule {}
