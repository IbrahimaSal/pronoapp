// TU, TDD (US-107) : messages socket.io du data-service (/live) traduits en score et en événement.

import { describe, expect, it } from 'vitest';
import { parseLiveMessage } from './live-protocol';

describe('parseLiveMessage', () => {
  it('snapshot : score en nombres, minute et période', () => {
    expect(parseLiveMessage('snapshot', { fixtureId: 'f1', data: { status: 'LIVE', homeScore: '2', awayScore: '1', minute: '67', period: 'SECOND_HALF' } })).toEqual({
      fixtureId: 'f1',
      score: { homeScore: 2, awayScore: 1, minute: 67, period: 'SECOND_HALF' },
      event: null,
    });
  });

  it('update SCORE_UPDATE : score depuis data', () => {
    expect(parseLiveMessage('update', { fixtureId: 'f1', event: 'SCORE_UPDATE', data: { homeScore: '3', awayScore: '1', minute: '' } })).toEqual({
      fixtureId: 'f1',
      score: { homeScore: 3, awayScore: 1, minute: null, period: null },
      event: 'SCORE_UPDATE',
    });
  });

  it('update sans score : événement seul', () => {
    expect(parseLiveMessage('update', { fixtureId: 'f1', event: 'MATCH_FINISHED' })).toEqual({ fixtureId: 'f1', score: null, event: 'MATCH_FINISHED' });
  });

  it('ignore un message mal formé ou un score illisible', () => {
    expect(parseLiveMessage('update', null)).toBeNull();
    expect(parseLiveMessage('update', { event: 'SCORE_UPDATE' })).toBeNull();
    expect(parseLiveMessage('snapshot', { fixtureId: 'f1', data: { homeScore: 'x', awayScore: '1' } })).toEqual({ fixtureId: 'f1', score: null, event: null });
    expect(parseLiveMessage('update', { fixtureId: 'f1', event: 'INCONNU' })).toEqual({ fixtureId: 'f1', score: null, event: null });
  });
});
