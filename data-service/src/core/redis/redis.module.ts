import { Module } from '@nestjs/common';
import { RedisProvider } from './redis.provider';
import { StreamService } from './stream.service';

@Module({
  providers: [RedisProvider, StreamService],
  exports: [RedisProvider, StreamService],
})
export class RedisModule {}
