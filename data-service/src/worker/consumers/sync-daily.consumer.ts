import { Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';

@Processor('sync-daily')
export class SyncDailyConsumer extends WorkerHost {
  private readonly logger = new Logger(SyncDailyConsumer.name);

  async process(_job: Job): Promise<void> {
    this.logger.debug('sync-daily: no provider configured — skipping (US-053)');
  }
}
