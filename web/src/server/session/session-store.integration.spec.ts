// TI, TDD (US-100) : sessions dans un Redis réel (TestContainers, redis:7-alpine).

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startRedis, stopRedis, type TestRedis } from '../testing/redis-container';
import { ServiceUnavailableError } from './errors';
import { createRedis } from './redis';
import { SESSION_TTL_SECONDS, SessionStore, type SessionData } from './session-store';

const SESSION: SessionData = {
  accessToken: 'acces-1',
  refreshToken: 'renouvellement-1',
  accessExpiresAt: 1_700_000_000_000,
  user: { id: 'u1', username: 'joueur' },
};

describe('SessionStore (integration, Redis réel)', () => {
  let testRedis: TestRedis;
  let store: SessionStore;

  beforeAll(async () => {
    testRedis = await startRedis();
    store = new SessionStore(testRedis.redis);
  }, 60_000);

  afterAll(async () => {
    await stopRedis(testRedis);
  });

  beforeEach(async () => {
    await testRedis.redis.flushall();
  });

  it('crée une session sous web:session:<id> avec une durée de vie d\'environ 7 jours', async () => {
    const id = await store.create(SESSION);
    const ttl = await testRedis.redis.ttl(`web:session:${id}`);
    expect(ttl).toBeGreaterThan(SESSION_TTL_SECONDS - 5);
    expect(ttl).toBeLessThanOrEqual(SESSION_TTL_SECONDS);
  });

  it('génère des identifiants opaques, différents à chaque session, sans donnée lisible', async () => {
    const first = await store.create(SESSION);
    const second = await store.create(SESSION);
    expect(first).not.toBe(second);
    expect(first).toMatch(/^[A-Za-z0-9_-]{43}$/);
    for (const fragment of ['u1', 'joueur', 'acces', 'renouvellement']) {
      expect(first).not.toContain(fragment);
    }
  });

  it('relit les jetons, l\'échéance et l\'utilisateur enregistrés', async () => {
    const id = await store.create(SESSION);
    expect(await store.get(id)).toEqual(SESSION);
  });

  it('renvoie « aucune session » pour un identifiant inconnu', async () => {
    expect(await store.get('inconnu')).toBeNull();
  });

  it('prolonge la durée de vie à l\'enregistrement de nouveaux jetons', async () => {
    const id = await store.create(SESSION);
    await testRedis.redis.expire(`web:session:${id}`, 60);
    await store.save(id, { ...SESSION, accessToken: 'acces-2' });
    expect(await testRedis.redis.ttl(`web:session:${id}`)).toBeGreaterThan(SESSION_TTL_SECONDS - 5);
    expect((await store.get(id))?.accessToken).toBe('acces-2');
  });

  it('supprime la session', async () => {
    const id = await store.create(SESSION);
    await store.delete(id);
    expect(await store.get(id)).toBeNull();
  });

  it('Redis injoignable -> erreur « indisponible », distincte de « aucune session »', async () => {
    const unreachable = createRedis({ host: '127.0.0.1', port: 1 });
    unreachable.on('error', () => undefined);
    const offline = new SessionStore(unreachable);
    await expect(offline.get('quelconque')).rejects.toBeInstanceOf(ServiceUnavailableError);
    unreachable.disconnect();
  }, 15_000);
});
