// TU, TDD (US-100) : quand renouveler le jeton d'accès.

import { describe, expect, it } from 'vitest';
import { needsRefresh, REFRESH_MARGIN_MS } from './token-expiry';

const NOW = 1_000_000_000_000;

describe('needsRefresh', () => {
  it('jeton valable encore longtemps -> pas de renouvellement', () => {
    expect(needsRefresh(NOW + 2 * 60 * 60 * 1000, NOW)).toBe(false);
  });

  it('jeton dans la marge avant échéance -> renouvellement', () => {
    expect(needsRefresh(NOW + REFRESH_MARGIN_MS - 1, NOW)).toBe(true);
  });

  it('jeton échu -> renouvellement', () => {
    expect(needsRefresh(NOW - 1, NOW)).toBe(true);
  });
});
