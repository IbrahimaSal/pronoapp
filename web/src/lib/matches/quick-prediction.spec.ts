// TU (US-109) : envoi automatique du prono rapide à la sortie de la carte.

import { describe, expect, it } from 'vitest';
import { shouldAutoSubmit } from './quick-prediction';

const none = { home: '', away: '' };

describe('shouldAutoSubmit', () => {
  it('envoie un nouveau score complet', () => {
    expect(shouldAutoSubmit({ home: '2', away: '1', saved: none, locked: false })).toBe(true);
  });

  it('n\'envoie rien tant qu\'un des deux scores manque', () => {
    expect(shouldAutoSubmit({ home: '2', away: '', saved: none, locked: false })).toBe(false);
    expect(shouldAutoSubmit({ home: '', away: '1', saved: none, locked: false })).toBe(false);
  });

  it('n\'envoie rien si le score n\'a pas changé', () => {
    expect(shouldAutoSubmit({ home: '2', away: '1', saved: { home: '2', away: '1' }, locked: false })).toBe(false);
  });

  it('renvoie un score modifié', () => {
    expect(shouldAutoSubmit({ home: '2', away: '3', saved: { home: '2', away: '1' }, locked: false })).toBe(true);
  });

  it('n\'envoie rien pendant un envoi ou après le coup d\'envoi', () => {
    expect(shouldAutoSubmit({ home: '2', away: '1', saved: none, locked: true })).toBe(false);
  });
});
