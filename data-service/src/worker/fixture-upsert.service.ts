import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class FixtureUpsertService {
  private readonly logger = new Logger(FixtureUpsertService.name);

  async upsertFixture(_sport: string, _raw: unknown, _opts?: unknown): Promise<'created' | 'updated' | 'skipped'> {
    this.logger.debug('fixture-upsert: no provider configured — skipping (US-053)');
    return 'skipped';
  }
}
