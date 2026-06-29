import { Controller, Get, Inject, Param, Res, Sse } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';
import { Redis } from 'ioredis';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Response = any;
import { REDIS_CLIENT } from '../shared/redis/redis.provider';
import { LiveSubscriptionService } from './live-subscription.service';

@Controller('fixtures')
export class SseGateway {
  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly liveSubscription: LiveSubscriptionService,
  ) {}

  // Strategy 2: SSE stream
  @Sse(':id/live/stream')
  stream(@Param('id') id: string, @Res() res: Response): Observable<MessageEvent> {
    const subject = new Subject<MessageEvent>();

    // Heartbeat every 30s
    const heartbeat = setInterval(() => {
      if (!subject.closed) {
        subject.next({ data: JSON.stringify({ event: 'heartbeat' }) } as MessageEvent);
      }
    }, 30_000);

    const onMessage = (message: string) => {
      try {
        const parsed = JSON.parse(message);
        subject.next({ data: message } as MessageEvent);

        if (parsed.event === 'MATCH_FINISHED') {
          cleanup();
        }
      } catch { /* ignore */ }
    };

    const cleanup = () => {
      clearInterval(heartbeat);
      this.liveSubscription.unsubscribe(id, onMessage).catch(() => null);
      if (!subject.closed) subject.complete();
    };

    res.on('close', cleanup);

    // Send initial snapshot from Redis
    this.redis.hgetall(`fixture:${id}:live`).then((hash) => {
      if (hash && Object.keys(hash).length > 0) {
        subject.next({ data: JSON.stringify({ event: 'SNAPSHOT', data: hash }) } as MessageEvent);
      }
    }).catch(() => null);

    // Subscribe to Redis Pub/Sub
    this.liveSubscription.subscribe(id, onMessage).catch(() => null);

    return subject.asObservable();
  }
}
