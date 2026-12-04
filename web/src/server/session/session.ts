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

type ApiOptions = { method?: string; body?: unknown };
type OnExpired = (returnPath: string) => Promise<never>;

const loginPath = (returnPath: string) => `/connexion?retour=${encodeURIComponent(returnPath)}`;

// Page ou Route Handler : le rendu ne peut pas écrire de cookie, /session-expiree s'en charge.
const expireFromPage: OnExpired = async (returnPath) => redirect(expiredPath(returnPath));

// Server Action : elle peut écrire le cookie, l'efface elle-même et mène directement à la connexion. Passer par
// /session-expiree laisserait l'adresse du navigateur sur ce Route Handler, où les actions du formulaire de connexion
// échouent.
const expireFromAction: OnExpired = async (returnPath) => {
  await clearSessionCookie();
  redirect(`/connexion?${new URLSearchParams({ expiree: '1', retour: returnPath }).toString()}`);
};

async function userOrRedirect(returnPath: string, onExpired: OnExpired): Promise<SessionUser> {
  const state = await readSession();
  if (state.kind === 'aucune') redirect(loginPath(returnPath));
  if (state.kind === 'inconnue') return onExpired(returnPath);
  return state.user;
}

// Sans cookie : connexion ; session absente ou renouvellement refusé : expiration.
async function callOrRedirect<T>(
  returnPath: string,
  path: string,
  options: ApiOptions | undefined,
  onExpired: OnExpired,
): Promise<T> {
  const id = await sessionId();
  if (!id) redirect(loginPath(returnPath));
  try {
    return await sessionServices().api.call<T>(id, path, options);
  } catch (error) {
    if (error instanceof SessionExpiredError) return onExpired(returnPath);
    throw error;
  }
}

// Pour une page protégée : l'utilisateur connecté, ou une redirection vers la connexion avec retour.
export const requireUser = (returnPath: string) => userOrRedirect(returnPath, expireFromPage);

// Appel authentifié à l'API depuis une page ou un Route Handler. Une Server Action utilise callApiInAction.
export const callApi = <T>(returnPath: string, path: string, options?: ApiOptions) =>
  callOrRedirect<T>(returnPath, path, options, expireFromPage);

export const requireUserInAction = (returnPath: string) => userOrRedirect(returnPath, expireFromAction);

export const callApiInAction = <T>(returnPath: string, path: string, options?: ApiOptions) =>
  callOrRedirect<T>(returnPath, path, options, expireFromAction);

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
