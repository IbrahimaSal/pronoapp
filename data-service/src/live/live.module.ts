import { Module } from '@nestjs/common';
import { LivePollingController } from './live-polling.controller';
import { SseGateway } from './sse.gateway';
import { WsGateway } from './ws.gateway';
import { LiveSubscriptionService } from './live-subscription.service';

@Module({
  controllers: [LivePollingController, SseGateway],
  providers: [WsGateway, LiveSubscriptionService],
})
export class LiveModule {}
