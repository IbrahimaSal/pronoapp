// TI, TDD (US-100) : appels authentifiés et renouvellement. Redis réel (TestContainers), API simulée.
// Le jeton de renouvellement de l'API est rotatif : deux renouvellements concurrents déconnectent le joueur.

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FetchLike } from '../api/request-api';
import { startRedis, stopRedis, type TestRedis } from '../testing/redis-container';
import { ApiSession } from './api-session';
import { ServiceUnavailableError, SessionExpiredError } from './errors';
import { SessionStore, type SessionData } from './session-store';

const API = 'http://api.test/api';
const HOUR = 60 * 60 * 1000;

// API simulée : jetons d'accès valables tant qu'ils sont les derniers émis, renouvellement rotatif comme
// auth.service.ts (l'ancien jeton de renouvellement est supprimé, le réutiliser donne 401).
class FakeApi {
  validRefresh = new Set<string>(['renouvellement-0']);
  validAccess = new Set<string>(['acces-0']);
  refreshCalls = 0;
  logoutBodies: unknown[] = [];
  down = false;
  refreshDelayMs = 30;
  private counter = 0;

  readonly fetch: FetchLike = async (url, init) => {
    if (this.down) throw new TypeError('fetch failed');
    const path = url.slice(API.length);
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    const bearer = (init.headers as Record<string, string>).Authorization?.replace('Bearer ', '');

    if (path === '/auth/refresh') {
      this.refreshCalls += 1;
      await new Promise((resolve) => setTimeout(resolve, this.refreshDelayMs));
      if (!this.validRefresh.delete(body.refreshToken)) return json(401, { message: 'Refresh token invalide' });
      this.counter += 1;
      const accessToken = `acces-${this.counter}`;
      const refreshToken = `renouvellement-${this.counter}`;
      this.validAccess.add(accessToken);
      this.validRefresh.add(refreshToken);
      return json(200, { user: { id: 'u1', username: 'joueur' }, accessToken, refreshToken, expiresIn: 7200 });
    }
    if (!bearer || !this.validAccess.has(bearer)) return json(401, { message: 'Unauthorized' });
    if (path === '/auth/logout') {
      this.logoutBodies.push(body);
      this.validRefresh.delete(body.refreshToken);
      return new Response(null, { status: 204 });
    }
    return json(200, { chemin: path, jeton: bearer });
  };
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function session(accessExpiresAt: number): SessionData {
  return {
    accessToken: 'acces-0',
    refreshToken: 'renouvellement-0',
    accessExpiresAt,
    user: { id: 'u1', username: 'joueur' },
  };
}

describe('Appels API avec session (integration)', () => {
  let testRedis: TestRedis;
  let store: SessionStore;
  let api: FakeApi;

  const client = () => new ApiSession({ store, apiUrl: API, fetch: api.fetch, lockTtlMs: 3_000, pollMs: 10 });

  beforeAll(async () => {
    testRedis = await startRedis();
    store = new SessionStore(testRedis.redis);
  }, 60_000);

  afterAll(async () => {
    await stopRedis(testRedis);
  });

  beforeEach(async () => {
    await testRedis.redis.flushall();
    api = new FakeApi();
  });

  it('jeton valable -> appel avec Authorization Bearer, aucun renouvellement', async () => {
    const id = await store.create(session(Date.now() + HOUR));
    const result = await client().call<{ jeton: string }>(id, '/leagues');
    expect(result).toEqual({ chemin: '/leagues', jeton: 'acces-0' });
    expect(api.refreshCalls).toBe(0);
  });

  it('jeton échu -> un renouvellement, nouveaux jetons enregistrés, appel abouti', async () => {
    const id = await store.create(session(Date.now() - 1));
    const result = await client().call<{ jeton: string }>(id, '/leagues');
    expect(result.jeton).toBe('acces-1');
    expect(api.refreshCalls).toBe(1);
    const stored = await store.get(id);
    expect(stored?.refreshToken).toBe('renouvellement-1');
    expect(stored?.accessExpiresAt).toBeGreaterThan(Date.now() + HOUR);
  });

  it('cinq appels simultanés avec un jeton échu -> un seul POST /auth/refresh, les cinq aboutissent', async () => {
    const id = await store.create(session(Date.now() - 1));
    const sessionClient = client();
    const results = await Promise.all(
      Array.from({ length: 5 }, () => sessionClient.call<{ jeton: string }>(id, '/leagues')),
    );
    expect(api.refreshCalls).toBe(1);
    expect(results.map((r) => r.jeton)).toEqual(Array(5).fill('acces-1'));
  });

  it('cinq appels simultanés depuis deux instances du client (verrou partagé) -> un seul renouvellement', async () => {
    const id = await store.create(session(Date.now() - 1));
    const [first, second] = [client(), client()];
    const results = await Promise.all(
      [first, second, first, second, first].map((c) => c.call<{ jeton: string }>(id, '/leagues')),
    );
    expect(api.refreshCalls).toBe(1);
    expect(results.map((r) => r.jeton)).toEqual(Array(5).fill('acces-1'));
  });

  it('401 de l\'API avec un jeton réputé valable -> un renouvellement puis une seule nouvelle tentative', async () => {
    const id = await store.create(session(Date.now() + HOUR));
    api.validAccess.clear();
    const result = await client().call<{ jeton: string }>(id, '/leagues');
    expect(result.jeton).toBe('acces-1');
    expect(api.refreshCalls).toBe(1);
  });

  it('renouvellement refusé (401) -> session supprimée, erreur « session expirée »', async () => {
    const id = await store.create(session(Date.now() - 1));
    api.validRefresh.clear();
    await expect(client().call(id, '/leagues')).rejects.toBeInstanceOf(SessionExpiredError);
    expect(await store.get(id)).toBeNull();
  });

  it('API injoignable pendant le renouvellement -> session conservée, erreur « indisponible »', async () => {
    const id = await store.create(session(Date.now() - 1));
    api.down = true;
    await expect(client().call(id, '/leagues')).rejects.toBeInstanceOf(ServiceUnavailableError);
    expect((await store.get(id))?.refreshToken).toBe('renouvellement-0');
  });

  it('déconnexion -> POST /auth/logout avec le jeton de renouvellement, puis session supprimée', async () => {
    const id = await store.create(session(Date.now() + HOUR));
    await client().logout(id);
    expect(api.logoutBodies).toEqual([{ refreshToken: 'renouvellement-0' }]);
    expect(api.validRefresh.size).toBe(0);
    expect(await store.get(id)).toBeNull();
  });

  it('déconnexion avec API injoignable -> session supprimée quand même', async () => {
    const id = await store.create(session(Date.now() + HOUR));
    api.down = true;
    await client().logout(id);
    expect(await store.get(id)).toBeNull();
  });
});
