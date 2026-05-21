import { Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { SportType } from '@prisma/client-ds';
import { BackfillService } from '../../admin/backfill.service';

@Processor('backfill-single')
export class BackfillSingleConsumer extends WorkerHost {
  private readonly logger = new Logger(BackfillSingleConsumer.name);

  constructor(private readonly backfillService: BackfillService) {
    super();
  }

  async process(job: Job<{ sport: string; externalId: string }>): Promise<void> {
    const { sport, externalId } = job.data;
    this.logger.log(`Processing backfill-single: ${sport}/${externalId}`);
    try {
      const result = await this.backfillService.backfillSingle(
        sport.toUpperCase() as SportType,
        externalId,
      );
      this.logger.log(`Backfill-single done: ${result.competition} — ${result.fetched} fixtures`);
    } catch (err) {
      this.logger.error(`Backfill-single failed for ${sport}/${externalId}: ${err.message}`);
      throw err;
    }
  }
}
