import { forwardRef, Module } from '@nestjs/common';
import { EventsModule } from '../events/events.module';
import { LiveGateway } from './live.gateway';
import { LiveController } from './live.controller';

@Module({
  imports: [forwardRef(() => EventsModule)],
  controllers: [LiveController],
  providers: [LiveGateway],
  exports: [LiveGateway],
})
export class LiveModule {}
