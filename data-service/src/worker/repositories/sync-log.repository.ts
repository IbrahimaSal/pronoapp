import { Injectable } from '@nestjs/common';
import { DsSyncLog, SyncType } from '@prisma/client-ds';
import { PrismaService } from '../../shared/prisma/prisma.service';

export interface CreateSyncLogData {
  type:           SyncType;
  sport?:         string;
  competition_id?: string;
  from_date?:     Date;
  to_date?:       Date;
  competitions:   number;
  fixtures:       number;
  details?:       object;
}

@Injectable()
export class SyncLogRepository {
  constructor(private readonly prisma: PrismaService) {}

  createLog(data: CreateSyncLogData): Promise<DsSyncLog> {
    return this.prisma.dsSyncLog.create({ data });
  }

  getLastUpdateLog(sport: string): Promise<DsSyncLog | null> {
    return this.prisma.dsSyncLog.findFirst({
      where:   { type: 'UPDATE_SEED', sport },
      orderBy: { executed_at: 'desc' },
    });
  }

  getLastUpdateLogForCompetition(competitionId: string): Promise<DsSyncLog | null> {
    return this.prisma.dsSyncLog.findFirst({
      where:   { type: 'UPDATE_SEED', competition_id: competitionId },
      orderBy: { executed_at: 'desc' },
    });
  }

  getLastFirstSeed(): Promise<DsSyncLog | null> {
    return this.prisma.dsSyncLog.findFirst({
      where:   { type: 'FIRST_SEED' },
      orderBy: { executed_at: 'desc' },
    });
  }
}
