import 'server-only';
import type { AuthResponse } from '@matchflair/shared-types/auth.types';
import { requestApi, type FetchLike } from '../api/request-api';
import { ApiRequestError, ServiceUnavailableError, SessionExpiredError } from './errors';
import type { SessionData, SessionStore } from './session-store';
import { needsRefresh } from './token-expiry';

interface ApiSessionOptions {
  store: SessionStore;
  apiUrl: string;
  fetch: FetchLike;
  now?: () => number;
  // Durée maximale d'un renouvellement, et donc de l'attente des autres requêtes.
  lockTtlMs?: number;
  pollMs?: number;
}

export function sessionFromAuth(auth: AuthResponse, now: number): SessionData {
  return {
    accessToken: auth.accessToken,
    refreshToken: auth.refreshToken,
    accessExpiresAt: now + auth.expiresIn * 1000,
    user: { id: auth.user.id, username: auth.user.username },
  };
}

// Appels authentifiés à l'API pour une session. Le jeton de renouvellement de l'API est rotatif (l'ancien est
// supprimé à chaque POST /auth/refresh) : deux renouvellements concurrents déconnecteraient le joueur. D'où un seul
// renouvellement à la fois par session, dans le processus (promesse partagée) et entre processus (verrou Redis).
export class ApiSession {
  private readonly store: SessionStore;
  private readonly apiUrl: string;
  private readonly fetch: FetchLike;
  private readonly now: () => number;
  private readonly lockTtlMs: number;
  private readonly pollMs: number;
  private readonly refreshing = new Map<string, Promise<SessionData>>();

  constructor(options: ApiSessionOptions) {
    this.store = options.store;
    this.apiUrl = options.apiUrl;
    this.fetch = options.fetch;
    this.now = options.now ?? Date.now;
    this.lockTtlMs = options.lockTtlMs ?? 10_000;
    this.pollMs = options.pollMs ?? 50;
  }

  async call<T>(sessionId: string, path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
    let session = await this.current(sessionId);
    if (needsRefresh(session.accessExpiresAt, this.now())) {
      session = await this.refresh(sessionId, session.accessToken);
    }

    let result = await requestApi(this.fetch, this.apiUrl, path, { ...options, accessToken: session.accessToken });
    if (result.status === 401) {
      session = await this.refresh(sessionId, session.accessToken);
      result = await requestApi(this.fetch, this.apiUrl, path, { ...options, accessToken: session.accessToken });
    }

    if (result.status >= 500) throw new ServiceUnavailableError(result);
    if (result.status >= 400) throw new ApiRequestError(result.status, result.body);
    return result.body as T;
  }

  // La session locale est supprimée quoi qu'il arrive ; la révocation côté API est faite si elle répond.
  async logout(sessionId: string): Promise<void> {
    try {
      let session = await this.store.get(sessionId);
      if (session && needsRefresh(session.accessExpiresAt, this.now())) {
        session = await this.refresh(sessionId, session.accessToken);
      }
      if (session) {
        await requestApi(this.fetch, this.apiUrl, '/auth/logout', {
          method: 'POST',
          body: { refreshToken: session.refreshToken },
          accessToken: session.accessToken,
        });
      }
    } catch {
      // API ou renouvellement en échec : rien de plus à révoquer d'ici.
    } finally {
      await this.store.delete(sessionId);
    }
  }

  private async current(sessionId: string): Promise<SessionData> {
    const session = await this.store.get(sessionId);
    if (!session) throw new SessionExpiredError();
    return session;
  }

  // `staleAccessToken` : le jeton jugé périmé par l'appelant. Si la session en porte déjà un autre, un
  // renouvellement a eu lieu entre-temps et il suffit de le relire.
  private refresh(sessionId: string, staleAccessToken: string): Promise<SessionData> {
    const pending = this.refreshing.get(sessionId);
    if (pending) return pending;

    const promise = this.refreshAcrossProcesses(sessionId, staleAccessToken).finally(() => {
      this.refreshing.delete(sessionId);
    });
    this.refreshing.set(sessionId, promise);
    return promise;
  }

  private async refreshAcrossProcesses(sessionId: string, staleAccessToken: string): Promise<SessionData> {
    const deadline = this.now() + this.lockTtlMs;
    while (this.now() < deadline) {
      const lock = await this.store.acquireRefreshLock(sessionId, this.lockTtlMs);
      if (lock) {
        try {
          return await this.refreshHoldingLock(sessionId, staleAccessToken);
        } finally {
          await this.store.releaseRefreshLock(sessionId, lock).catch(() => undefined);
        }
      }

      const renewed = await this.waitForOtherRefresh(sessionId, staleAccessToken, deadline);
      if (renewed) return renewed;
    }
    throw new ServiceUnavailableError('Renouvellement trop long');
  }

  private async refreshHoldingLock(sessionId: string, staleAccessToken: string): Promise<SessionData> {
    const session = await this.current(sessionId);
    if (session.accessToken !== staleAccessToken) return session;

    const result = await requestApi(this.fetch, this.apiUrl, '/auth/refresh', {
      method: 'POST',
      body: { refreshToken: session.refreshToken },
    });
    if (result.status >= 400 && result.status < 500) {
      await this.store.delete(sessionId);
      throw new SessionExpiredError();
    }
    if (result.status !== 200 && result.status !== 201) throw new ServiceUnavailableError(result);

    const renewed = sessionFromAuth(result.body as AuthResponse, this.now());
    await this.store.save(sessionId, renewed);
    return renewed;
  }

  // Un autre processus renouvelle : attendre la nouvelle session, ou la libération du verrou pour réessayer.
  private async waitForOtherRefresh(
    sessionId: string,
    staleAccessToken: string,
    deadline: number,
  ): Promise<SessionData | null> {
    while (this.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, this.pollMs));
      const session = await this.current(sessionId);
      if (session.accessToken !== staleAccessToken) return session;
      if (!(await this.store.isRefreshLocked(sessionId))) return null;
    }
    return null;
  }
}
