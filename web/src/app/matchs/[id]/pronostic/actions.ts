'use server';

import { revalidatePath } from 'next/cache';
import { buildPredictionPayload } from '@matchflair/format';
import { webTexts } from '@matchflair/i18n/web';
import type { MyPrediction } from '@matchflair/shared-types/prediction.types';
import { safeReturnPath } from '../../../../server/auth/return-path';
import { globalPrediction, isUuid, myPredictionPath } from '../../../../server/matches/matches';
import { predictionErrorKind } from '../../../../server/predictions/prediction-error';
import { parseScore } from '../../../../server/predictions/prediction-payload';
import { ApiRequestError, ServiceUnavailableError } from '../../../../server/session/errors';
import { callApiInAction, requireUserInAction } from '../../../../server/session/session';

const errors = webTexts.pronostic.erreurs;

export type SavePredictionState =
  | { status: 'saisie' }
  | { status: 'enregistre'; homeScore: number; awayScore: number; isUpdate: boolean }
  | { status: 'ferme' }
  | { status: 'erreur'; message: string };

// Appelable sans passer par la page : la session est vérifiée d'abord, chaque champ est revalidé, l'adresse de
// retour n'est suivie que si c'est un chemin interne. Une session expirée lève la redirection de
// callApiInAction, qui ne doit pas être interceptée ici.
export async function savePredictionAction(
  _previous: SavePredictionState,
  formData: FormData,
): Promise<SavePredictionState> {
  const matchId = formData.get('match');
  const valid = typeof matchId === 'string' && isUuid(matchId);
  // `retour` : liste d'où vient un prono rapide (US-109), à retrouver après une session expirée.
  const retour = formData.get('retour');
  const returnPath = !valid
    ? '/competitions'
    : typeof retour === 'string' && retour !== ''
      ? safeReturnPath(retour)
      : `/matchs/${matchId}/pronostic`;
  await requireUserInAction(returnPath);
  if (!valid) return { status: 'erreur', message: errors.generique };

  const homeScore = parseScore(formData.get('domicile'));
  const awayScore = parseScore(formData.get('exterieur'));
  if (homeScore === null || awayScore === null) return { status: 'erreur', message: errors.score };

  try {
    const existing = globalPrediction(await callApiInAction<MyPrediction[]>(returnPath, myPredictionPath(matchId)));
    await callApiInAction(returnPath, '/predictions', {
      method: 'POST',
      body: { fixtureId: matchId, prediction: buildPredictionPayload(homeScore, awayScore, existing?.prediction ?? null) },
    });
    revalidatePath(`/matchs/${matchId}`);
    revalidatePath('/competitions/[id]', 'page');
    return { status: 'enregistre', homeScore, awayScore, isUpdate: existing !== null };
  } catch (error) {
    if (error instanceof ApiRequestError) {
      const kind = predictionErrorKind(error.status, error.body);
      if (kind === 'ferme') return { status: 'ferme' };
      if (kind === 'introuvable') return { status: 'erreur', message: webTexts.detailMatch.introuvable };
      return { status: 'erreur', message: errors.generique };
    }
    if (error instanceof ServiceUnavailableError) {
      return { status: 'erreur', message: webTexts.connexion.erreurs.indisponible };
    }
    throw error;
  }
}
