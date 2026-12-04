import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import type { AuthResponse } from '@matchflair/shared-types/auth.types';
import { serverConfig } from '../config';
import { ApiSession, sessionFromAuth } from './api-session';
import { SessionExpiredError } from './errors';
import { createRedis } from './redis';
import { EXPIRED_COOKIE_OPTIONS, SESSION_COOKIE, SESSION_COOKIE_OPTIONS } from './session-cookie';
import { SessionStore, type SessionUser } from './session-store';

// Un seul client par processus (connexion Redis, renouvellements en cours), conservé entre les rechargements à chaud
// du serveur de dev.
const globalForSession = globalThis as unknown as { webSession?: { store: SessionStore; api: ApiSession } };

function sessionServices() {
  if (!globalForSession.webSession) {
    const config = serverConfig();
    const redis = createRedis(config.redis);
    redis.on('error', (error) => console.error('[session] Redis :', error.message));
    const store = new SessionStore(redis);
    globalForSession.webSession = { store, api: new ApiSession({ store, apiUrl: config.apiUrl, fetch }) };
  }
  return globalForSession.webSession;
}

// Le cookie et Redis ne disent rien tant que le joueur n'est pas passé par la route d'expiration, qui efface le
// cookie : les pages ne peuvent pas écrire de cookie pendant leur rendu.
function expiredPath(returnPath?: string): string {
  return returnPath ? `/session-expiree?retour=${encodeURIComponent(returnPath)}` : '/session-expiree';
}

async function sessionId(): Promise<string | null> {
  return (await cookies()).get(SESSION_COOKIE)?.value ?? null;
}

type SessionState = { kind: 'aucune' } | { kind: 'inconnue' } | { kind: 'active'; user: SessionUser };

// Lève ServiceUnavailableError si Redis ne répond pas : la page d'erreur s'affiche, sans redirection.
export const readSession = cache(async (): Promise<SessionState> => {
  const id = await sessionId();
  if (!id) return { kind: 'aucune' };
  const session = await sessionServices().store.get(id);
  return session ? { kind: 'active', user: session.user } : { kind: 'inconnue' };
});

// Pour une page protégée : l'utilisateur connecté, ou une redirection vers la connexion avec retour.
export async function requireUser(returnPath: string): Promise<SessionUser> {
  const state = await readSession();
  if (state.kind === 'aucune') redirect(`/connexion?retour=${encodeURIComponent(returnPath)}`);
  if (state.kind === 'inconnue') redirect(expiredPath(returnPath));
  return state.user;
}

// Appel authentifié à l'API depuis une page, une Server Action ou un Route Handler. Sans cookie : connexion ;
// session absente ou renouvellement refusé : expiration.
export async function callApi<T>(
  returnPath: string,
  path: string,
  options?: { method?: string; body?: unknown },
): Promise<T> {
  const id = await sessionId();
  if (!id) redirect(`/connexion?retour=${encodeURIComponent(returnPath)}`);
  try {
    return await sessionServices().api.call<T>(id, path, options);
  } catch (error) {
    if (error instanceof SessionExpiredError) redirect(expiredPath(returnPath));
    throw error;
  }
}

// Server Action ou Route Handler seulement : pose le cookie.
export async function startSession(auth: AuthResponse): Promise<void> {
  const id = await sessionServices().store.create(sessionFromAuth(auth, Date.now()));
  (await cookies()).set(SESSION_COOKIE, id, SESSION_COOKIE_OPTIONS);
}

// Server Action ou Route Handler seulement : révoque côté API si possible, supprime la session et le cookie.
export async function endSession(): Promise<void> {
  const id = await sessionId();
  if (id) await sessionServices().api.logout(id);
  await clearSessionCookie();
}

// Server Action ou Route Handler seulement : efface le cookie de session.
export async function clearSessionCookie(): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, '', EXPIRED_COOKIE_OPTIONS);
}
