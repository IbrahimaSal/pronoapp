import { redirect } from 'next/navigation';
import { readSession } from '../server/session/session';

export default async function HomePage() {
  const state = await readSession();
  if (state.kind === 'active') redirect('/accueil');
  if (state.kind === 'inconnue') redirect('/session-expiree');
  redirect('/connexion');
}
