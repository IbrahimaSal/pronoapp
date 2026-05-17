import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../../prisma/prisma.module';
import { AdminController } from './admin.controller';
import { AdminCompetitionsService } from './admin-competitions.service';

@Module({
  imports: [PrismaModule, HttpModule, ConfigModule],
  controllers: [AdminController],
  providers: [AdminCompetitionsService],
})
export class AdminModule {}
