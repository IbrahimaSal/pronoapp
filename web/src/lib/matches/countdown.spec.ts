// TU (US-101) : durée avant le coup d'envoi, même format que useCountdown du mobile.

import { describe, expect, it } from 'vitest';
import { formatCountdown } from './countdown';

const MIN = 60_000;

describe('formatCountdown', () => {
  it('null quand le coup d\'envoi est passé', () => {
    expect(formatCountdown(0)).toBeNull();
    expect(formatCountdown(-MIN)).toBeNull();
  });

  it('minutes et secondes dans les cinq dernières minutes', () => {
    expect(formatCountdown(4 * MIN + 5_000)).toBe('4min 5s');
    expect(formatCountdown(42_000)).toBe('42s');
  });

  it('heures et minutes dans la journée', () => {
    expect(formatCountdown(2 * 60 * MIN + 7 * MIN)).toBe('2h 7min');
    expect(formatCountdown(30 * MIN)).toBe('30min');
  });

  it('jours et heures au-delà', () => {
    expect(formatCountdown(26 * 60 * MIN)).toBe('1j 2h');
  });
});
