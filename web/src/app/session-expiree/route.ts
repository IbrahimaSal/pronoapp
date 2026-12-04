import { redirect } from 'next/navigation';
import type { NextRequest } from 'next/server';
import { safeReturnPath } from '../../server/auth/return-path';
import { clearSessionCookie, readSession } from '../../server/session/session';

// Seul endroit où une page envoie un joueur dont la session n'existe plus : efface le cookie (impossible pendant le
// rendu d'une page), puis mène à la connexion avec le message d'expiration et l'adresse de retour.
export async function GET(request: NextRequest) {
  const retour = request.nextUrl.searchParams.get('retour');
  const state = await readSession();
  if (state.kind === 'active') redirect(safeReturnPath(retour));
  if (state.kind === 'inconnue') await clearSessionCookie();

  const params = new URLSearchParams({ expiree: '1' });
  if (retour) params.set('retour', safeReturnPath(retour));
  redirect(`/connexion?${params.toString()}`);
}
