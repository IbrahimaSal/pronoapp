import { Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';

@Processor('stale-resolver')
export class StaleResolverConsumer extends WorkerHost {
  private readonly logger = new Logger(StaleResolverConsumer.name);

  async process(_job: Job): Promise<void> {
    this.logger.debug('stale-resolver: no provider configured — skipping (US-053)');
  }
}
