// TU, TDD (US-101) : refus de l'API à l'enregistrement d'un pronostic, traduits en cas d'affichage.

import { describe, expect, it } from 'vitest';
import { predictionErrorKind } from './prediction-error';

describe('predictionErrorKind', () => {
  it('fermé quand le match n\'est plus à venir', () => {
    expect(predictionErrorKind(400, { message: 'Can only predict on scheduled fixtures' })).toBe('ferme');
  });

  it('fermé quand le coup d\'envoi est passé', () => {
    expect(predictionErrorKind(400, { message: 'Cannot predict after the fixture has started' })).toBe('ferme');
  });

  it('introuvable quand le match n\'existe pas', () => {
    expect(predictionErrorKind(404, { message: 'Fixture not found' })).toBe('introuvable');
  });

  it('erreur générique pour un autre refus, sans exposer le message de l\'API', () => {
    expect(predictionErrorKind(400, { message: 'homeScore must be a non-negative integer' })).toBe('erreur');
    expect(predictionErrorKind(400, { message: ['bonus goalscorer fields cannot be set'] })).toBe('erreur');
    expect(predictionErrorKind(422, null)).toBe('erreur');
  });
});
