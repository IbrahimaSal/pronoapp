import { forwardRef, Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { ScoringModule } from '../scoring/scoring.module';
import { LeaguesModule } from '../leagues/leagues.module';
import { LiveModule } from '../live/live.module';
import { EventsController } from './presentation/events.controller';
import { SportsController } from './presentation/sports.controller';
import { EventsService } from './application/events.service';
import { CompetitionPlayersService } from './application/competition-players.service';
import { MatchFinishedListener } from './application/match-finished.listener';
import { EventPrismaRepository } from './infrastructure/event.prisma.repository';
import { EVENT_REPOSITORY } from './domain/contracts/event.repository.contract';

@Module({
  imports: [
    PrismaModule,
    ScoringModule,
    LeaguesModule,
    forwardRef(() => LiveModule),
  ],
  controllers: [EventsController, SportsController],
  providers: [
    EventsService,
    CompetitionPlayersService,
    MatchFinishedListener,
    {
      provide: EVENT_REPOSITORY,
      useClass: EventPrismaRepository,
    },
  ],
  exports: [EVENT_REPOSITORY, EventsService],
})
export class EventsModule {}
