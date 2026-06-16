import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { HttpModule } from '@nestjs/axios';
import { PrismaModule } from '../../prisma/prisma.module';
import { ScoringModule } from '../scoring/scoring.module';
import { LeaguesModule } from '../leagues/leagues.module';
import { EventsController } from './presentation/events.controller';
import { EventsService } from './application/events.service';
import { CompetitionPlayersService } from './application/competition-players.service';
import { EventPrismaRepository } from './infrastructure/event.prisma.repository';
import { EVENT_REPOSITORY } from './domain/contracts/event.repository.contract';

@Module({
  imports: [
    PrismaModule,
    ScoringModule,
    LeaguesModule,
    HttpModule,
    BullModule.registerQueue({ name: 'fixture-enrichment' }),
  ],
  controllers: [EventsController],
  providers: [
    EventsService,
    CompetitionPlayersService,
    {
      provide: EVENT_REPOSITORY,
      useClass: EventPrismaRepository,
    },
  ],
  exports: [EVENT_REPOSITORY, EventsService],
})
export class EventsModule {}
