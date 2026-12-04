import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, SESSION_COOKIE_OPTIONS } from './server/session/session-cookie';

// Prolonge le cookie de session à chaque visite : sa durée suit celle de la session Redis, prolongée à chaque
// renouvellement, alors qu'une page ne peut pas écrire de cookie pendant son rendu. Aucune décision d'accès ici :
// chaque page et chaque action vérifie la session elle-même.
export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const id = request.cookies.get(SESSION_COOKIE)?.value;
  // GET seulement : une Server Action (POST) peut effacer le cookie, le proxy ne doit pas le reposer.
  if (id && request.method === 'GET') {
    response.cookies.set(SESSION_COOKIE, id, SESSION_COOKIE_OPTIONS);
  }
  return response;
}

export const config = {
  matcher: [
    {
      source: '/((?!_next/static|_next/image|icon.svg|matchflair.apk|session-expiree).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
