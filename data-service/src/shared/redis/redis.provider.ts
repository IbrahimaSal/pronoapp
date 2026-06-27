import { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

export const REDIS_CLIENT = 'REDIS_CLIENT';
export const REDIS_SUBSCRIBER = 'REDIS_SUBSCRIBER';

function createRedis(config: ConfigService): Redis {
  return new Redis({
    host: config.get<string>('redis.host', 'localhost'),
    port: config.get<number>('redis.port', 6379),
    password: config.get<string>('redis.password') || undefined,
    lazyConnect: true,
    maxRetriesPerRequest: null,
  });
}

export const RedisClientProvider: Provider = {
  provide: REDIS_CLIENT,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => {
    const client = createRedis(config);
    client.connect().catch(() => null);
    return client;
  },
};

export const RedisSubscriberProvider: Provider = {
  provide: REDIS_SUBSCRIBER,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => {
    const sub = createRedis(config);
    sub.connect().catch(() => null);
    return sub;
  },
};
