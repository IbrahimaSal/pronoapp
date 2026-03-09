import { Module } from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { CompetitionController } from './competition.controller';
import { CompetitionService } from './competition.service';

@Module({
  controllers: [CompetitionController],
  providers: [PrismaService, CompetitionService],
})
export class CompetitionModule {}
