import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { OddsApiClient } from './odds-api.client';
import { OddsEnrichmentService } from './odds-enrichment.service';
import { PrismaService } from '../shared/prisma/prisma.service';
import { FixtureRepository } from '../worker/repositories/fixture.repository';

@Module({
  imports: [ConfigModule],
  providers: [OddsApiClient, OddsEnrichmentService, PrismaService, FixtureRepository],
  exports: [OddsEnrichmentService],
})
export class OddsModule {}
