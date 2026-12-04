import { formatKickoffDateTime, formatKickoffTime, formatLongDay, formatMatchDate, formatShortDate } from './dateFormat';

describe('formatKickoffTime', () => {
  it('affiche 21:00 à Paris pour 20:00 UTC en hiver', () => {
    expect(formatKickoffTime('2027-01-15T20:00:00Z', 'Europe/Paris')).toBe('21:00');
  });

  it('affiche 21:00 à Paris pour 19:00 UTC en été', () => {
    expect(formatKickoffTime('2027-07-15T19:00:00Z', 'Europe/Paris')).toBe('21:00');
  });
});

describe('sans fuseau', () => {
  const iso = '2027-01-15T20:00:00Z';

  it('formatMatchDate rend le même texte que toLocaleDateString du runtime', () => {
    expect(formatMatchDate(iso)).toBe(
      new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }),
    );
  });

  it('formatShortDate rend le même texte que toLocaleDateString du runtime', () => {
    expect(formatShortDate(iso)).toBe(
      new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }),
    );
  });
});

describe('avec fuseau', () => {
  it('formatMatchDate change de jour selon le fuseau', () => {
    expect(formatMatchDate('2027-01-15T23:30:00Z', 'Europe/Paris')).toBe('16 janvier 2027');
    expect(formatMatchDate('2027-01-15T23:30:00Z', 'UTC')).toBe('15 janvier 2027');
  });
});

describe('formatLongDay et formatKickoffDateTime', () => {
  it('donnent le jour et l\'heure de Paris pour 23:30 UTC en hiver (lendemain à 00:30)', () => {
    expect(formatLongDay('2027-01-15T23:30:00Z', 'Europe/Paris')).toBe('samedi 16 janvier');
    expect(formatKickoffDateTime('2027-01-15T23:30:00Z', 'Europe/Paris')).toBe('16 janv., 00:30');
  });
});
