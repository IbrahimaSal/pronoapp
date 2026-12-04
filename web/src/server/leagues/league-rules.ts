import type { LeagueRuleOverride, LeagueRuleView } from '@matchflair/shared-types/league.types';
import { apiMessage } from '../api/api-result';

type EditableRule = Pick<
  LeagueRuleView,
  'ruleId' | 'label' | 'minPoints' | 'maxPoints' | 'isEnabledGlobally' | 'effectivePoints' | 'effectiveIsActive'
>;

export type RulesParseResult =
  | { ok: true; overrides: LeagueRuleOverride[] }
  | { ok: false; error: 'bornes' | 'desactivee'; rule: EditableRule };

const INTEGER = /^-?\d+$/;

// Formulaire d'un onglet : `points-<ruleId>` et case `actif-<ruleId>` par règle affichée. Seuls les changements
// partent à l'API (qui fusionne règle par règle) ; bornes et activation contrôlées comme le fait l'API.
export function parseRuleOverrides<T extends EditableRule>(form: FormData, rules: T[]): RulesParseResult {
  const overrides: LeagueRuleOverride[] = [];
  for (const rule of rules) {
    const raw = form.get(`points-${rule.ruleId}`);
    if (typeof raw !== 'string') continue;
    const value = raw.trim();
    const points = Number(value);
    if (!INTEGER.test(value) || points < rule.minPoints || points > rule.maxPoints) {
      return { ok: false, error: 'bornes', rule };
    }
    const isActive = form.has(`actif-${rule.ruleId}`);
    if (isActive && !rule.isEnabledGlobally) return { ok: false, error: 'desactivee', rule };

    const override: LeagueRuleOverride = { ruleId: rule.ruleId };
    if (points !== rule.effectivePoints) override.points = points;
    if (isActive !== rule.effectiveIsActive) override.isActive = isActive;
    if (Object.keys(override).length > 1) overrides.push(override);
  }
  return { ok: true, overrides };
}

const LOCKED = 'Scoring rules are locked once the first prediction is submitted';

export function rulesErrorKind(status: number, body: unknown): 'verrouillees' | 'erreur' {
  return status === 403 && apiMessage(body) === LOCKED ? 'verrouillees' : 'erreur';
}
