// TU, TDD (US-101) : saisie du score. La fusion avec les prédictions bonus est testée dans @matchflair/format.

import { describe, expect, it } from 'vitest';
import { parseScore } from './prediction-payload';

describe('parseScore', () => {
  it('accepte un entier de 0 à 99 saisi en chiffres', () => {
    expect(parseScore('0')).toBe(0);
    expect(parseScore('7')).toBe(7);
    expect(parseScore('99')).toBe(99);
    expect(parseScore(' 3 ')).toBe(3);
  });

  it('refuse le vide, les signes, les décimales, les lettres et plus de deux chiffres', () => {
    for (const raw of ['', '-1', '1.5', '1e1', 'a', '100', null, undefined, 3]) {
      expect(parseScore(raw)).toBeNull();
    }
  });
});
