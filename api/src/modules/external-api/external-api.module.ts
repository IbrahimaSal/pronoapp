import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { ApiFootballService } from './api-football.service';
import { ApiSportsMultiService, TheSportsDbApiService } from './api-sports-multi.service';
import { AllSportsApiService } from './allsports-api.service';
import { SyncService } from './sync/sync.service';
import { SyncTeamsService } from './sync/sync-teams.service';
import { SyncFixturesService } from './sync/sync-fixtures.service';
import { ExternalApiController } from './external-api.controller';

@Module({
  imports: [PrismaModule],
  controllers: [ExternalApiController],
  providers: [
    ApiFootballService,
    ApiSportsMultiService,
    TheSportsDbApiService,
    AllSportsApiService,
    SyncService,
    SyncTeamsService,
    SyncFixturesService,
  ],
  exports: [SyncService],
})
export class ExternalApiModule {}
