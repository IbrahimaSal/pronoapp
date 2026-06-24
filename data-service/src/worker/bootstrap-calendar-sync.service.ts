import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class BootstrapCalendarSyncService {
  private readonly logger = new Logger(BootstrapCalendarSyncService.name);

  async run(): Promise<void> {
    this.logger.log('bootstrap-calendar: no provider configured — skipping (US-053)');
  }
}
