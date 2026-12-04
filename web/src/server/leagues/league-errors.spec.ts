// TU, TDD (US-102) : refus de POST /leagues/join traduits en messages pour le joueur.

import { describe, expect, it } from 'vitest';
import { joinErrorKind, normalizeInviteCode } from './league-errors';

const body = (message: string) => ({ statusCode: 400, message, error: 'Bad Request' });

describe('joinErrorKind', () => {
  it('code inconnu sur un 404', () => {
    expect(joinErrorKind(404, { statusCode: 404, message: 'Invalid invite code' })).toBe('inconnu');
  });

  it('distingue les trois refus 400 par le message de l\'API', () => {
    expect(joinErrorKind(400, body('This league is no longer active'))).toBe('inactive');
    expect(joinErrorKind(400, body('You are already a member of this league'))).toBe('dejaMembre');
    expect(joinErrorKind(400, body('This league is full'))).toBe('complete');
  });

  it('erreur générique pour tout autre refus', () => {
    expect(joinErrorKind(400, body('inviteCode should not be empty'))).toBe('erreur');
    expect(joinErrorKind(500, null)).toBe('erreur');
  });
});

describe('normalizeInviteCode', () => {
  it('met en majuscules et retire les espaces autour', () => {
    expect(normalizeInviteCode(' ab12cd34 ')).toBe('AB12CD34');
  });

  it('refuse le vide, plus de 8 caractères et les caractères hors lettres et chiffres', () => {
    for (const raw of ['', '   ', 'ABCDEFGHI', 'AB-12', null, 3]) expect(normalizeInviteCode(raw)).toBeNull();
  });
});
