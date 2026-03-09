import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

const JOB_DEFAULTS = {
  attempts: 4,
  backoff: { type: 'exponential', delay: 1000 },
  removeOnComplete: true,
  removeOnFail: 100,
};

@Injectable()
export class JobProducer {
  constructor(
    @InjectQueue('sync-daily') private readonly syncQueue: Queue,
    @InjectQueue('livescore') private readonly livescoreQueue: Queue,
    @InjectQueue('fixture-enrichment') private readonly enrichmentQueue: Queue,
  ) {}

  async enqueueSyncDaily(sport?: string): Promise<void> {
    await this.syncQueue.add('sync', { sport }, JOB_DEFAULTS);
  }

  async enqueueLivescore(sport?: string): Promise<void> {
    await this.livescoreQueue.add('poll', { sport }, JOB_DEFAULTS);
  }

  async enqueueEnrichment(fixtureId: string, sport: string): Promise<void> {
    await this.enrichmentQueue.add('enrich', { fixtureId, sport }, JOB_DEFAULTS);
  }
}
