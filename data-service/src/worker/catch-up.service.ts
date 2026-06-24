import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class CatchUpService {
  private readonly logger = new Logger(CatchUpService.name);

  async run(): Promise<void> {
    this.logger.log('catch-up: no provider configured — skipping (US-053)');
  }
}
