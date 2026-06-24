import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class BackfillService {
  private readonly logger = new Logger(BackfillService.name);

  async backfillSingle(_sport: string, _externalId: string): Promise<{ competition: string; fetched: number }> {
    this.logger.log('backfill-single: no provider configured — skipping (US-053)');
    return { competition: 'unknown', fetched: 0 };
  }

  async backfill(_sport?: string): Promise<{ competition: string; fetched: number; sport: string }[]> {
    this.logger.log('backfill: no provider configured — skipping (US-053)');
    return [];
  }

  async enqueueEnrichmentForSport(_sport: string): Promise<number> {
    return 0;
  }
}
