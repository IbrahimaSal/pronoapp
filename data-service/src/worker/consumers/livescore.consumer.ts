import { Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';

@Processor('livescore')
export class LivescoreConsumer extends WorkerHost {
  private readonly logger = new Logger(LivescoreConsumer.name);

  async process(_job: Job): Promise<void> {
    this.logger.debug('livescore: no provider configured — skipping (US-053)');
  }
}
