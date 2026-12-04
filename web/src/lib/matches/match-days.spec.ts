// TU, TDD (US-101) : matchs d'une compétition groupés par jour à l'heure de Paris, jour affiché par défaut.

import { describe, expect, it } from 'vitest';
import { groupMatchesByDay, isDayKey, parisDayKey, pickDefaultDay, pickNextDay } from './match-days';

const match = (id: string, startsAt: string, status = 'SCHEDULED') => ({ id, startsAt, status });

describe('parisDayKey', () => {
  it('donne le jour de Paris, pas celui du serveur en UTC (23:30 UTC en hiver = lendemain)', () => {
    expect(parisDayKey('2027-01-15T23:30:00Z')).toBe('2027-01-16');
  });

  it('applique l\'heure d\'été (22:30 UTC en juillet = lendemain 00:30)', () => {
    expect(parisDayKey('2027-07-15T22:30:00Z')).toBe('2027-07-16');
    expect(parisDayKey('2027-07-15T21:30:00Z')).toBe('2027-07-15');
  });
});

describe('groupMatchesByDay', () => {
  it('groupe par jour de Paris, jours et matchs triés chronologiquement', () => {
    const days = groupMatchesByDay([
      match('c', '2027-01-16T20:00:00Z'),
      match('b', '2027-01-15T23:30:00Z'),
      match('a', '2027-01-15T18:00:00Z'),
    ]);
    expect(days.map((d) => d.key)).toEqual(['2027-01-15', '2027-01-16']);
    expect(days[0].matches.map((m) => m.id)).toEqual(['a']);
    expect(days[1].matches.map((m) => m.id)).toEqual(['b', 'c']);
  });

  it('signale un jour contenant un match en direct', () => {
    const days = groupMatchesByDay([match('a', '2027-01-15T18:00:00Z', 'LIVE'), match('b', '2027-01-16T18:00:00Z')]);
    expect(days.map((d) => d.hasLive)).toEqual([true, false]);
  });

  it('renvoie une liste vide sans match', () => {
    expect(groupMatchesByDay([])).toEqual([]);
  });
});

describe('pickDefaultDay', () => {
  const days = groupMatchesByDay([
    match('a', '2027-01-10T18:00:00Z'),
    match('b', '2027-01-15T18:00:00Z'),
    match('c', '2027-01-20T18:00:00Z'),
  ]);

  it('choisit aujourd\'hui quand il y a des matchs ce jour-là', () => {
    expect(pickDefaultDay(days, new Date('2027-01-15T08:00:00Z'))).toBe('2027-01-15');
  });

  it('sinon le jour le plus proche d\'aujourd\'hui, passé ou à venir', () => {
    expect(pickDefaultDay(days, new Date('2027-01-18T08:00:00Z'))).toBe('2027-01-20');
    expect(pickDefaultDay(days, new Date('2027-01-12T08:00:00Z'))).toBe('2027-01-10');
  });

  it('en cas d\'égalité, le jour le plus ancien', () => {
    const around = groupMatchesByDay([match('a', '2027-01-14T18:00:00Z'), match('b', '2027-01-16T18:00:00Z')]);
    expect(pickDefaultDay(around, new Date('2027-01-15T08:00:00Z'))).toBe('2027-01-14');
  });

  it('prend aujourd\'hui à l\'heure de Paris (23:30 UTC le 14 = le 15 à Paris)', () => {
    expect(pickDefaultDay(days, new Date('2027-01-14T23:30:00Z'))).toBe('2027-01-15');
  });

  it('donne la priorité au jour d\'un match en direct', () => {
    const withLive = groupMatchesByDay([match('a', '2027-01-10T18:00:00Z', 'LIVE'), match('b', '2027-01-15T18:00:00Z')]);
    expect(pickDefaultDay(withLive, new Date('2027-01-15T08:00:00Z'))).toBe('2027-01-10');
  });

  it('renvoie null sans jour', () => {
    expect(pickDefaultDay([], new Date())).toBeNull();
  });
});

describe('isDayKey', () => {
  it('accepte AAAA-MM-JJ et refuse le reste', () => {
    expect(isDayKey('2027-01-15')).toBe(true);
    expect(isDayKey('2027-1-15')).toBe(false);
    expect(isDayKey('demain')).toBe(false);
    expect(isDayKey(undefined)).toBe(false);
    expect(isDayKey(['2027-01-15'])).toBe(false);
  });
});

describe('pickNextDay (journée de ligue)', () => {
  const NOW = new Date('2027-01-15T12:00:00Z');
  const day = (key: string, startsAt: string[], hasLive = false, status = 'FINISHED') => ({
    key,
    hasLive,
    matches: startsAt.map((s) => ({ startsAt: s, status: Date.parse(s) > NOW.getTime() ? 'SCHEDULED' : status })),
  });

  it('prend le jour d\'un match en direct', () => {
    expect(pickNextDay([day('2027-01-14', ['2027-01-14T20:00:00Z']), day('2027-01-15', [], true)], NOW)).toBe(
      '2027-01-15',
    );
  });

  it('sinon le premier jour avec un match à venir', () => {
    const days = [day('2027-01-10', ['2027-01-10T20:00:00Z']), day('2027-01-15', ['2027-01-15T10:00:00Z']), day('2027-01-16', ['2027-01-16T20:00:00Z'])];
    expect(pickNextDay(days, NOW)).toBe('2027-01-16');
  });

  it('compte comme en direct un match programmé dont le coup d\'envoi est passé', () => {
    const days = [day('2027-01-15', ['2027-01-15T10:00:00Z'], false, 'SCHEDULED'), day('2027-01-16', ['2027-01-16T20:00:00Z'])];
    expect(pickNextDay(days, NOW)).toBe('2027-01-15');
  });

  it('sinon le premier jour', () => {
    expect(pickNextDay([day('2027-01-10', ['2027-01-10T20:00:00Z'])], NOW)).toBe('2027-01-10');
    expect(pickNextDay([], NOW)).toBeNull();
  });
});
