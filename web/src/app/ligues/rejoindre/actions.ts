'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { webTexts } from '@matchflair/i18n/web';
import type { League } from '@matchflair/shared-types/league.types';
import { joinErrorKind, normalizeInviteCode } from '../../../server/leagues/league-errors';
import { ApiRequestError, ServiceUnavailableError } from '../../../server/session/errors';
import { callApiInAction, requireUserInAction } from '../../../server/session/session';

const errors = webTexts.ligues.erreurs;
const RETURN_PATH = '/ligues/rejoindre';

export type JoinLeagueState = { message: string | null };

// Session vérifiée d'abord, code revalidé ; les refus de l'API deviennent des messages, la redirection après
// adhésion sort du try (elle lève une exception que Next.js doit recevoir).
export async function joinLeagueAction(_previous: JoinLeagueState, formData: FormData): Promise<JoinLeagueState> {
  await requireUserInAction(RETURN_PATH);
  const raw = formData.get('code');
  if (typeof raw !== 'string' || raw.trim() === '') return { message: errors.vide };
  const inviteCode = normalizeInviteCode(raw);
  if (!inviteCode) return { message: errors.inconnu };

  let league: League;
  try {
    league = await callApiInAction<League>(RETURN_PATH, '/leagues/join', { method: 'POST', body: { inviteCode } });
  } catch (error) {
    if (error instanceof ApiRequestError) return { message: errors[joinErrorKind(error.status, error.body)] };
    if (error instanceof ServiceUnavailableError) return { message: webTexts.connexion.erreurs.indisponible };
    throw error;
  }
  revalidatePath('/accueil');
  revalidatePath('/ligues');
  redirect(`/ligues/${league.id}?rejointe=1`);
}
