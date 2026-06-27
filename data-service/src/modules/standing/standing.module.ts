import { Module } from '@nestjs/common';
import { StandingController } from './standing.controller';

@Module({
  controllers: [StandingController],
})
export class StandingModule {}
