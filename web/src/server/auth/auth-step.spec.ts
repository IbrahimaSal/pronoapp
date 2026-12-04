// TU, TDD (US-100) : choix de l'état de /connexion et traduction des erreurs de l'API en libellés.

import { describe, expect, it } from 'vitest';
import { interpretAuthError, stepForEmail } from './auth-step';

describe('stepForEmail (réponse de check/email -> état de /connexion)', () => {
  it('compte existant avec mot de passe -> état « compte existant »', () => {
    expect(stepForEmail('a@b.fr', { exists: true, hasPassword: true })).toBe('motDePasse');
  });

  it('compte existant sans mot de passe -> état « compte Google »', () => {
    expect(stepForEmail('a@gmail.com', { exists: true, hasPassword: false })).toBe('compteGoogle');
  });

  it('compte inconnu -> état « nouveau compte »', () => {
    expect(stepForEmail('a@b.fr', { exists: false, hasPassword: false })).toBe('nouveau');
  });

  it('compte inconnu en @gmail.com ou @googlemail.com, quelle que soit la casse -> état « nouveau compte Gmail »', () => {
    expect(stepForEmail(' Joueur@GMail.com ', { exists: false, hasPassword: false })).toBe('nouveauGmail');
    expect(stepForEmail('joueur@googlemail.com', { exists: false, hasPassword: false })).toBe('nouveauGmail');
  });
});

describe('messageForAuthError (erreur de l\'API -> libellé)', () => {
  it('login 401 -> « Email ou mot de passe incorrect »', () => {
    expect(interpretAuthError('login', { status: 401, body: { message: 'Invalid credentials' } })).toEqual({
      message: 'Email ou mot de passe incorrect',
    });
  });

  it('login 403 EMAIL_NOT_VERIFIED -> passage à l\'état vérification, sans message d\'erreur', () => {
    const body = { message: 'Email non vérifié', error: 'EMAIL_NOT_VERIFIED' };
    expect(interpretAuthError('login', { status: 403, body })).toEqual({ step: 'code' });
  });

  it('verify-email 400 code faux, expiré, trop d\'essais -> chacun son libellé', () => {
    for (const message of [
      'Code incorrect',
      'Code expiré, demandez un nouveau code',
      'Trop d\'essais, demandez un nouveau code',
    ]) {
      expect(interpretAuthError('verify', { status: 400, body: { message } })).toEqual({ message });
    }
    expect(interpretAuthError('verify', { status: 400, body: null })).toEqual({ message: 'Code incorrect' });
  });

  it('resend-code 429 -> délai de renvoi repris de retryAfter', () => {
    const body = { message: 'Renvoyer dans 45 s', retryAfter: 45 };
    expect(interpretAuthError('resend', { status: 429, body })).toEqual({ attendre: 45 });
  });

  it('compte suspendu -> message de l\'API affiché tel quel', () => {
    const message = 'Votre compte a été suspendu. Contactez un administrateur.';
    expect(interpretAuthError('login', { status: 401, body: { message } })).toEqual({ message });
  });

  it('erreur réseau ou 5xx -> « service indisponible », aucun détail technique', () => {
    const expected = { message: 'Le service ne répond pas pour le moment. Réessayez dans quelques instants.' };
    expect(interpretAuthError('login', null)).toEqual(expected);
    expect(interpretAuthError('register', { status: 502, body: { message: 'Bad gateway' } })).toEqual(expected);
  });
});
