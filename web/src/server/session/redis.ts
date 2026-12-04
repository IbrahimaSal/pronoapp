import 'server-only';
import Redis from 'ioredis';

export interface RedisOptions {
  host: string;
  port: number;
  password?: string;
}

// Échec rapide plutôt qu'attente : une page doit afficher l'erreur en quelques secondes si Redis est arrêté.
export function createRedis({ host, port, password }: RedisOptions): Redis {
  return new Redis({
    host,
    port,
    password: password || undefined,
    connectTimeout: 2_000,
    commandTimeout: 2_000,
    maxRetriesPerRequest: 1,
  });
}
