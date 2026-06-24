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
    @InjectQueue('stale-resolver') private readonly staleQueue: Queue,
    @InjectQueue('fixture-enrichment') private readonly enrichmentQueue: Queue,
    @InjectQueue('backfill-single') private readonly backfillSingleQueue: Queue,
  ) {}

  async enqueueSyncDaily(mode: 'full' | 'today' = 'full', sport?: string): Promise<void> {
    await this.syncQueue.add('sync', { mode, sport }, JOB_DEFAULTS);
  }

  async enqueueLivescore(sport?: string): Promise<void> {
    await this.livescoreQueue.add('poll', { sport }, JOB_DEFAULTS);
  }

  async enqueueStaleResolver(): Promise<void> {
    await this.staleQueue.add('resolve', {}, JOB_DEFAULTS);
  }

  async enqueueEnrichment(fixtureId: string, sport: string): Promise<void> {
    await this.enrichmentQueue.add('enrich', { fixtureId, sport }, JOB_DEFAULTS);
  }

  async enqueueBackfillSingle(sport: string, externalId: string, seasonYear?: number): Promise<void> {
    await this.backfillSingleQueue.add('backfill-single', { sport, externalId, seasonYear }, JOB_DEFAULTS);
  }
}
