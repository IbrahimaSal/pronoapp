'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { webTexts } from '@matchflair/i18n/web';
import type { User } from '@matchflair/shared-types/auth.types';
import { AVATAR_IDS } from '../../lib/avatars/avatars';
import { ApiRequestError, ServiceUnavailableError } from '../../server/session/errors';
import { callApiInAction, endSession, requireUserInAction } from '../../server/session/session';

// Sans session, il n'y a rien à fermer : endSession ne fait alors qu'effacer le cookie.
export async function logoutAction(): Promise<void> {
  await endSession();
  redirect('/connexion');
}

const errors = webTexts.profil.erreurs;
const USERNAME = /^[a-zA-Z0-9_]{3,30}$/;
const EDIT_PATH = '/profil/modifier';

export type ProfileState = { message: string | null };

// Session vérifiée d'abord ; pseudo au motif de l'API, avatar limité à la liste connue (jamais une adresse libre).
export async function updateProfileAction(_previous: ProfileState, formData: FormData): Promise<ProfileState> {
  await requireUserInAction(EDIT_PATH);
  const username = formData.get('pseudo');
  const avatar = formData.get('avatar');
  if (typeof username !== 'string' || !USERNAME.test(username.trim())) return { message: errors.pseudo };
  const avatarUrl = typeof avatar === 'string' && AVATAR_IDS.includes(avatar) ? avatar : undefined;

  try {
    await callApiInAction<User>(EDIT_PATH, '/auth/me', {
      method: 'PATCH',
      body: { username: username.trim(), ...(avatarUrl ? { avatarUrl } : {}) },
    });
  } catch (error) {
    if (error instanceof ApiRequestError) return { message: error.status === 409 ? errors.pris : errors.erreur };
    if (error instanceof ServiceUnavailableError) return { message: webTexts.connexion.erreurs.indisponible };
    throw error;
  }
  revalidatePath('/profil');
  revalidatePath('/accueil');
  redirect('/profil?enregistre=1');
}
