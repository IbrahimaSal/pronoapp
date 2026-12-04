import { SESSION_TTL_SECONDS } from './session-store';

// Préfixe __Host- : le navigateur refuse ce cookie s'il n'est pas Secure, sur le chemin /, sans domaine.
export const SESSION_COOKIE = '__Host-mf_session';

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'lax',
  path: '/',
  maxAge: SESSION_TTL_SECONDS,
} as const;

// Effacement : mêmes attributs que la pose, sinon le navigateur refuse l'en-tête pour un cookie __Host-.
export const EXPIRED_COOKIE_OPTIONS = { ...SESSION_COOKIE_OPTIONS, maxAge: 0 } as const;
