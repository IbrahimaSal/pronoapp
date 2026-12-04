// TU, TDD (US-110) : formulaire de création d'une ligue revalidé côté serveur avant POST /leagues.

import { describe, expect, it } from 'vitest';
import { parseCompetitionIds, parseCreateLeague } from './league-form';

const UUID_A = '5b80f583-0dd8-4c09-9cc6-07a9b6189c83';
const UUID_B = '45dc1852-6b47-435b-8470-ce02e7a592a1';

const form = (fields: Record<string, string | string[]>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    for (const v of Array.isArray(value) ? value : [value]) data.append(key, v);
  }
  return data;
};

describe('parseCreateLeague', () => {
  it('accepte une ligue complète', () => {
    expect(
      parseCreateLeague(
        form({ nom: ' Les Experts ', description: ' Entre amis ', type: 'PUBLIC', membres: '12', competition: [UUID_A, UUID_B], bareme: 'FUN' }),
      ),
    ).toEqual({
      ok: true,
      value: { name: 'Les Experts', description: 'Entre amis', type: 'PUBLIC', maxMembers: 12, competitionIds: [UUID_A, UUID_B], preset: 'FUN' },
    });
  });

  it('valeurs par défaut : privée, sans limite, standard, sans compétition', () => {
    expect(parseCreateLeague(form({ nom: 'Ligue' }))).toEqual({
      ok: true,
      value: { name: 'Ligue', description: undefined, type: 'PRIVATE', maxMembers: undefined, competitionIds: [], preset: 'STANDARD' },
    });
  });

  it('refuse un nom vide ou trop long', () => {
    expect(parseCreateLeague(form({ nom: '   ' }))).toEqual({ ok: false, error: 'nom' });
    expect(parseCreateLeague(form({ nom: 'x'.repeat(101) }))).toEqual({ ok: false, error: 'nom' });
  });

  it('refuse moins de 2 membres ou un nombre invalide', () => {
    for (const membres of ['1', '0', '-3', '2.5', 'dix']) {
      expect(parseCreateLeague(form({ nom: 'L', membres }))).toEqual({ ok: false, error: 'membres' });
    }
  });

  it('erreur générique pour un type, un barème, une description ou une compétition falsifiés', () => {
    expect(parseCreateLeague(form({ nom: 'L', type: 'SECRET' }))).toEqual({ ok: false, error: 'invalide' });
    expect(parseCreateLeague(form({ nom: 'L', bareme: 'CUSTOM' }))).toEqual({ ok: false, error: 'invalide' });
    expect(parseCreateLeague(form({ nom: 'L', description: 'x'.repeat(501) }))).toEqual({ ok: false, error: 'invalide' });
    expect(parseCreateLeague(form({ nom: 'L', competition: 'pas-un-uuid' }))).toEqual({ ok: false, error: 'invalide' });
  });
});

describe('parseCompetitionIds', () => {
  it('garde les identifiants sans doublon, refuse tout le lot sur un identifiant invalide', () => {
    expect(parseCompetitionIds(form({ competition: [UUID_A, UUID_A, UUID_B] }))).toEqual([UUID_A, UUID_B]);
    expect(parseCompetitionIds(form({}))).toEqual([]);
    expect(parseCompetitionIds(form({ competition: [UUID_A, 'x'] }))).toBeNull();
  });
});
