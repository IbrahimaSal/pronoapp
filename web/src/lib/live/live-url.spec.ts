// TU (US-107) : matchs suivis en direct sur une page.

import { describe, expect, it } from 'vitest';
import { liveFixtureIds } from './live-url';

const NOW = new Date('2027-01-15T20:00:00Z');
const m = (id: string, status: string, startsAt = '2027-01-15T19:00:00Z') => ({ id, status, startsAt });

describe('liveFixtureIds', () => {
  it('en direct et programmés dont le coup d\'envoi est passé, 5 au plus', () => {
    expect(liveFixtureIds([m('a', 'LIVE'), m('b', 'SCHEDULED'), m('c', 'SCHEDULED', '2027-01-15T21:00:00Z'), m('d', 'FINISHED')], NOW)).toEqual(['a', 'b']);
    expect(liveFixtureIds(['1', '2', '3', '4', '5', '6'].map((id) => m(id, 'LIVE')), NOW)).toHaveLength(5);
    expect(liveFixtureIds([m('x', 'FINISHED')], NOW)).toEqual([]);
  });
});
