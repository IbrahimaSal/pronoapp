import { GenericContainer, type StartedTestContainer } from 'testcontainers';
import type Redis from 'ioredis';
import { createRedis } from '../session/redis';

export interface TestRedis {
  container: StartedTestContainer;
  redis: Redis;
}

export async function startRedis(): Promise<TestRedis> {
  const container = await new GenericContainer('redis:7-alpine').withExposedPorts(6379).start();
  const redis = createRedis({ host: container.getHost(), port: container.getMappedPort(6379) });
  return { container, redis };
}

export async function stopRedis({ container, redis }: TestRedis): Promise<void> {
  redis.disconnect();
  await container.stop();
}
