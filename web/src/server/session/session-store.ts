import 'server-only';
import { randomBytes } from 'node:crypto';
import type Redis from 'ioredis';
import type { User } from '@matchflair/shared-types/auth.types';
import { ServiceUnavailableError } from './errors';

export type SessionUser = Pick<User, 'id' | 'username'>;

export interface SessionData {
  accessToken: string;
  refreshToken: string;
  // Échéance du jeton d'accès, en millisecondes depuis l'époque Unix.
  accessExpiresAt: number;
  user: SessionUser;
}

// Durée du jeton de renouvellement de l'API (JWT_REFRESH_EXPIRATION, 7 jours).
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

const RELEASE_LOCK = "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) end return 0";

export class SessionStore {
  constructor(
    private readonly redis: Redis,
    private readonly ttlSeconds = SESSION_TTL_SECONDS,
  ) {}

  private static key(id: string): string {
    return `web:session:${id}`;
  }

  private static lockKey(id: string): string {
    return `web:refresh-lock:${id}`;
  }

  async create(data: SessionData): Promise<string> {
    const id = randomBytes(32).toString('base64url');
    await this.save(id, data);
    return id;
  }

  async get(id: string): Promise<SessionData | null> {
    const raw = await this.run(() => this.redis.get(SessionStore.key(id)));
    return raw ? (JSON.parse(raw) as SessionData) : null;
  }

  // Chaque enregistrement repart pour la durée complète : la session vit tant que le joueur revient.
  async save(id: string, data: SessionData): Promise<void> {
    await this.run(() => this.redis.set(SessionStore.key(id), JSON.stringify(data), 'EX', this.ttlSeconds));
  }

  async delete(id: string): Promise<void> {
    await this.run(() => this.redis.del(SessionStore.key(id)));
  }

  // Verrou de renouvellement partagé par tous les processus : renvoie un jeton à rendre, ou null si déjà pris.
  async acquireRefreshLock(id: string, ttlMs: number): Promise<string | null> {
    const token = randomBytes(16).toString('hex');
    const result = await this.run(() => this.redis.set(SessionStore.lockKey(id), token, 'PX', ttlMs, 'NX'));
    return result === 'OK' ? token : null;
  }

  async isRefreshLocked(id: string): Promise<boolean> {
    return (await this.run(() => this.redis.exists(SessionStore.lockKey(id)))) === 1;
  }

  async releaseRefreshLock(id: string, token: string): Promise<void> {
    await this.run(() => this.redis.eval(RELEASE_LOCK, 1, SessionStore.lockKey(id), token));
  }

  private async run<T>(command: () => Promise<T>): Promise<T> {
    try {
      return await command();
    } catch (error) {
      throw new ServiceUnavailableError(error);
    }
  }
}
