'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { presetRuleOverrides } from '@matchflair/format';
import { webTexts } from '@matchflair/i18n/web';
import type { League, LeagueRuleOverride, LeagueRuleView } from '@matchflair/shared-types/league.types';
import { parseCreateLeague } from '../../../server/leagues/league-form';
import { ApiRequestError, ServiceUnavailableError } from '../../../server/session/errors';
import { callApiInAction, requireUserInAction } from '../../../server/session/session';

const errors = webTexts.ligues.creation.erreurs;
const RETURN_PATH = '/ligues/creer';

export type CreateLeagueState = { message: string | null; step: 1 | 2 };

// Session vérifiée d'abord, formulaire revalidé. Les surcharges du préréglage sont calculées ici à partir des règles
// globales relues, comme le mobile les calcule (fonction partagée), pour que les deux applis créent le même barème.
export async function createLeagueAction(_previous: CreateLeagueState, formData: FormData): Promise<CreateLeagueState> {
  await requireUserInAction(RETURN_PATH);
  const parsed = parseCreateLeague(formData);
  if (!parsed.ok) return { message: errors[parsed.error], step: parsed.error === 'invalide' ? 2 : 1 };
  const input = parsed.value;

  let league: League;
  try {
    const globalRules = input.preset === 'STANDARD' ? [] : await callApiInAction<LeagueRuleView[]>(RETURN_PATH, '/leagues/rules/global');
    const rules: LeagueRuleOverride[] = [...presetRuleOverrides(input.preset, globalRules)].map(([ruleId, o]) => ({
      ruleId,
      points: o.points,
      isActive: o.isActive,
    }));
    league = await callApiInAction<League>(RETURN_PATH, '/leagues', {
      method: 'POST',
      body: {
        name: input.name,
        description: input.description,
        type: input.type,
        maxMembers: input.maxMembers,
        seasonIds: input.competitionIds.length > 0 ? input.competitionIds : undefined,
        scoringPreset: input.preset,
        rules: rules.length > 0 ? rules : undefined,
      },
    });
  } catch (error) {
    if (error instanceof ApiRequestError) return { message: errors.invalide, step: 2 };
    if (error instanceof ServiceUnavailableError) return { message: webTexts.connexion.erreurs.indisponible, step: 2 };
    throw error;
  }
  revalidatePath('/accueil');
  revalidatePath('/ligues');
  redirect(`/ligues/${league.id}/classement?creee=1`);
}
