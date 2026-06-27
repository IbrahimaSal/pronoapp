import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { GamificationController } from './presentation/gamification.controller';
import { GamificationService } from './application/gamification.service';
import { BadgeUnlockService } from './application/badge-unlock.service';

@Module({
  imports: [PrismaModule],
  controllers: [GamificationController],
  providers: [GamificationService, BadgeUnlockService],
  exports: [GamificationService, BadgeUnlockService],
})
export class GamificationModule {}
