import { Module } from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { FixtureController } from './fixture.controller';
import { FixtureService } from './fixture.service';
import { FixtureSerializer } from './fixture.serializer';

@Module({
  controllers: [FixtureController],
  providers: [PrismaService, FixtureService, FixtureSerializer],
  exports: [FixtureService],
})
export class FixtureModule {}
