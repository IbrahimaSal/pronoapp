'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { webTexts } from '@matchflair/i18n/web';
import type { LeagueRuleView } from '@matchflair/shared-types/league.types';
import { parseRuleOverrides, rulesErrorKind } from '../../../../server/leagues/league-rules';
import { isUuid } from '../../../../server/matches/matches';
import { ApiRequestError, ServiceUnavailableError } from '../../../../server/session/errors';
import { callApiInAction, requireUserInAction } from '../../../../server/session/session';

const errors = webTexts.regles.erreurs;
const CATEGORIES = ['BASE', 'BONUS_MATCH', 'MULTIPLIER', 'PENALTY'];

export type RulesState = { title: string | null; message: string | null };

// Session vérifiée d'abord ; bornes et activation contrôlées sur les règles relues côté serveur (pas sur ce que
// le formulaire prétend) ; l'API garde les droits (créateur) et le verrouillage.
export async function updateRulesAction(_previous: RulesState, formData: FormData): Promise<RulesState> {
  const id = formData.get('ligue');
  const valid = typeof id === 'string' && isUuid(id);
  const path = valid ? `/ligues/${id}/regles` : '/ligues';
  await requireUserInAction(path);
  const category = formData.get('categorie');
  if (!valid || typeof category !== 'string' || !CATEGORIES.includes(category)) {
    return { title: null, message: errors.erreur };
  }

  try {
    const rules = await callApiInAction<LeagueRuleView[]>(path, `/leagues/${id}/rules`);
    const parsed = parseRuleOverrides(formData, rules.filter((r) => r.category === category));
    if (!parsed.ok) {
      const { label, minPoints, maxPoints } = parsed.rule;
      return {
        title: null,
        message: parsed.error === 'bornes' ? errors.bornes(label, minPoints, maxPoints) : errors.desactivee(label),
      };
    }
    if (parsed.overrides.length > 0) {
      await callApiInAction(path, `/leagues/${id}/rules`, { method: 'PUT', body: { rules: parsed.overrides } });
    }
  } catch (error) {
    if (error instanceof ApiRequestError) {
      return rulesErrorKind(error.status, error.body) === 'verrouillees'
        ? { title: errors.verrouilleesTitre, message: errors.verrouillees }
        : { title: null, message: errors.erreur };
    }
    if (error instanceof ServiceUnavailableError) return { title: null, message: webTexts.connexion.erreurs.indisponible };
    throw error;
  }
  revalidatePath(path);
  redirect(`${path}?categorie=${category}`);
}
