// TU, TDD (US-111) : saisie des règles d'une ligue revalidée avant PUT /leagues/:id/rules, refus de l'API traduits.

import { describe, expect, it } from 'vitest';
import { parseRuleOverrides, rulesErrorKind } from './league-rules';

const rule = (ruleId: string, over: Record<string, unknown> = {}) => ({
  ruleId,
  label: `Règle ${ruleId}`,
  minPoints: 0,
  maxPoints: 100,
  isEnabledGlobally: true,
  effectivePoints: 10,
  effectiveIsActive: true,
  ...over,
});
const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.append(k, v);
  return data;
};

describe('parseRuleOverrides', () => {
  const rules = [rule('a'), rule('b', { effectiveIsActive: false }), rule('c', { isEnabledGlobally: false, effectiveIsActive: false })];

  it('ne renvoie que les règles modifiées, points et activation séparément', () => {
    const result = parseRuleOverrides(form({ 'points-a': '25', 'actif-a': 'on', 'points-b': '10', 'actif-b': 'on' }), rules);
    expect(result).toEqual({ ok: true, overrides: [{ ruleId: 'a', points: 25 }, { ruleId: 'b', isActive: true }] });
  });

  it('ignore les règles absentes du formulaire (autre onglet)', () => {
    expect(parseRuleOverrides(form({ 'points-a': '10', 'actif-a': 'on' }), rules)).toEqual({ ok: true, overrides: [] });
  });

  it('une case décochée désactive la règle', () => {
    expect(parseRuleOverrides(form({ 'points-a': '10' }), rules)).toEqual({ ok: true, overrides: [{ ruleId: 'a', isActive: false }] });
  });

  it('refuse des points hors bornes ou non entiers en nommant la règle', () => {
    expect(parseRuleOverrides(form({ 'points-a': '101', 'actif-a': 'on' }), rules)).toEqual({ ok: false, error: 'bornes', rule: rules[0] });
    expect(parseRuleOverrides(form({ 'points-a': '1.5', 'actif-a': 'on' }), rules)).toEqual({ ok: false, error: 'bornes', rule: rules[0] });
  });

  it('accepte des points négatifs dans les bornes (malus)', () => {
    const malus = [rule('m', { minPoints: -50, maxPoints: 0, effectivePoints: -10 })];
    expect(parseRuleOverrides(form({ 'points-m': '-20', 'actif-m': 'on' }), malus)).toEqual({ ok: true, overrides: [{ ruleId: 'm', points: -20 }] });
  });

  it('refuse d\'activer une règle désactivée globalement', () => {
    expect(parseRuleOverrides(form({ 'points-c': '10', 'actif-c': 'on' }), rules)).toEqual({ ok: false, error: 'desactivee', rule: rules[2] });
  });
});

describe('rulesErrorKind', () => {
  it('distingue le verrouillage des autres refus', () => {
    expect(rulesErrorKind(403, { message: 'Scoring rules are locked once the first prediction is submitted' })).toBe('verrouillees');
    expect(rulesErrorKind(403, { message: 'Only league admins can update scoring rules' })).toBe('erreur');
    expect(rulesErrorKind(400, { message: 'whatever' })).toBe('erreur');
  });
});
