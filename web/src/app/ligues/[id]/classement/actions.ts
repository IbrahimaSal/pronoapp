'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { webTexts } from '@matchflair/i18n/web';
import { parseCompetitionIds } from '../../../../server/leagues/league-form';
import { isUuid } from '../../../../server/matches/matches';
import { ApiRequestError, ServiceUnavailableError } from '../../../../server/session/errors';
import { callApiInAction, requireUserInAction } from '../../../../server/session/session';

export type LeagueActionState = { message: string | null };

// Quitter ou supprimer : session vérifiée d'abord, identifiant validé, droits laissés à l'API (créateur seul pour
// supprimer, interdit de quitter pour lui). Tout refus devient le message de l'action, rien n'est perdu.
async function leagueAction(formData: FormData, path: (id: string) => string, message: string): Promise<LeagueActionState> {
  const id = formData.get('ligue');
  const valid = typeof id === 'string' && isUuid(id);
  await requireUserInAction(valid ? `/ligues/${id}/classement` : '/ligues');
  if (!valid) return { message };
  try {
    await callApiInAction(`/ligues/${id}/classement`, path(id), { method: 'DELETE' });
  } catch (error) {
    if (error instanceof ApiRequestError) return { message };
    if (error instanceof ServiceUnavailableError) return { message: webTexts.connexion.erreurs.indisponible };
    throw error;
  }
  revalidatePath('/accueil');
  revalidatePath('/ligues');
  redirect('/ligues');
}

export async function leaveLeagueAction(_previous: LeagueActionState, formData: FormData): Promise<LeagueActionState> {
  return leagueAction(formData, (id) => `/leagues/${id}/leave`, webTexts.ligues.quitter.erreur);
}

export async function deleteLeagueAction(_previous: LeagueActionState, formData: FormData): Promise<LeagueActionState> {
  return leagueAction(formData, (id) => `/leagues/${id}`, webTexts.ligues.supprimer.erreur);
}

export type CompetitionsState = { message: string | null };

// Créateur seulement (l'API refuse les autres) : remplace toute la liste des compétitions de la ligue.
export async function updateCompetitionsAction(_previous: CompetitionsState, formData: FormData): Promise<CompetitionsState> {
  const id = formData.get('ligue');
  const valid = typeof id === 'string' && isUuid(id);
  await requireUserInAction(valid ? `/ligues/${id}/classement` : '/ligues');
  const competitionIds = parseCompetitionIds(formData);
  const message = webTexts.ligues.erreurCompetitions;
  if (!valid || competitionIds === null) return { message };
  try {
    await callApiInAction(`/ligues/${id}/classement`, `/leagues/${id}/seasons`, {
      method: 'PUT',
      body: { seasonIds: competitionIds },
    });
  } catch (error) {
    if (error instanceof ApiRequestError) return { message };
    if (error instanceof ServiceUnavailableError) return { message: webTexts.connexion.erreurs.indisponible };
    throw error;
  }
  revalidatePath('/accueil');
  revalidatePath(`/ligues/${id}`);
  revalidatePath(`/ligues/${id}/classement`);
  return { message: null };
}
