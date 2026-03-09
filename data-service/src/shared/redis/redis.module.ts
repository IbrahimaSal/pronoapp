import { Global, Module } from '@nestjs/common';
import { RedisClientProvider, RedisSubscriberProvider } from './redis.provider';

@Global()
@Module({
  providers: [RedisClientProvider, RedisSubscriberProvider],
  exports: [RedisClientProvider, RedisSubscriberProvider],
})
export class RedisModule {}
