'use server';

import { redirect } from 'next/navigation';
import { endSession } from '../../server/session/session';

// Sans session, il n'y a rien à fermer : endSession ne fait alors qu'effacer le cookie.
export async function logoutAction(): Promise<void> {
  await endSession();
  redirect('/connexion');
}
