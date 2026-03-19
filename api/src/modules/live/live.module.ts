import { Module } from '@nestjs/common';
import { EventsModule } from '../events/events.module';
import { LiveGateway } from './live.gateway';
import { LiveController } from './live.controller';

@Module({
  imports: [EventsModule],
  controllers: [LiveController],
  providers: [LiveGateway],
})
export class LiveModule {}
