import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FootballDataClient } from './football-data.client';

@Module({
  imports: [ConfigModule],
  providers: [FootballDataClient],
  exports: [FootballDataClient],
})
export class FootballDataModule {}
