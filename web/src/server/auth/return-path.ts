const DEFAULT_RETURN_PATH = '/accueil';

const ORIGIN = 'http://interne.invalid';

// Le paramètre `retour` vient du navigateur : seul un chemin interne est suivi, sinon n'importe quel site
// deviendrait une destination après connexion. Les navigateurs lisent `\` comme `/` et ignorent les caractères de
// contrôle : `/\exemple.com` ou `/\t/exemple.com` mèneraient hors du site. Le contrôle porte aussi sur le chemin
// normalisé : `/.//exemple.com` ou `/%2e//exemple.com` deviennent `//exemple.com` une fois les points résolus.
export function safeReturnPath(value: string | null | undefined): string {
  if (!value || !isLocalPath(value)) return DEFAULT_RETURN_PATH;
  const url = new URL(value, ORIGIN);
  const path = `${url.pathname}${url.search}${url.hash}`;
  if (url.origin !== ORIGIN || url.pathname === '/connexion' || !isLocalPath(path)) return DEFAULT_RETURN_PATH;
  return path;
}

function isLocalPath(value: string): boolean {
  return value.startsWith('/') && !value.startsWith('//') && !/[\\\u0000-\u001f\u007f]/.test(value);
}
