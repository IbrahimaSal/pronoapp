import { Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { PresenceService } from './presence.service';

@Controller('presence')
export class PresenceController {
  constructor(private readonly presence: PresenceService) {}

  @Post('wake')
  @HttpCode(HttpStatus.NO_CONTENT)
  async wake(): Promise<void> {
    await this.presence.wake();
  }

  @Post('sleep')
  @HttpCode(HttpStatus.NO_CONTENT)
  async sleep(): Promise<void> {
    await this.presence.sleep();
  }
}
