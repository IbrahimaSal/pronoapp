/**
 * US-048 — TennisPredictionValidator : scores de set valides + cohérence winner/sets
 * Niveau : TU — fonction pure, zéro DB, zéro NestJS
 */
import { TennisPredictionValidator } from '../tennis-prediction.validator';

const validator = new TennisPredictionValidator();

function predict(winner: string, sets: Array<{ home: number; away: number }>) {
  return validator.validate({ winner, sets });
}

// ─── Scores de set valides ────────────────────────────────────────────────────

describe('TennisPredictionValidator — scores de set', () => {
  it('accepte un set 6-3 (score standard)', () => {
    const result = predict('home', [{ home: 6, away: 3 }, { home: 6, away: 2 }]);
    expect(result.valid).toBe(true);
  });

  it('accepte un set 6-0', () => {
    const result = predict('home', [{ home: 6, away: 0 }, { home: 6, away: 1 }]);
    expect(result.valid).toBe(true);
  });

  it('accepte un set 7-5', () => {
    const result = predict('home', [{ home: 7, away: 5 }, { home: 6, away: 3 }]);
    expect(result.valid).toBe(true);
  });

  it('accepte un set 7-6 (tiebreak)', () => {
    const result = predict('home', [{ home: 7, away: 6 }, { home: 6, away: 3 }]);
    expect(result.valid).toBe(true);
  });

  it('accepte un set 6-7 (tiebreak perdu)', () => {
    const result = predict('away', [{ home: 6, away: 7 }, { home: 3, away: 6 }]);
    expect(result.valid).toBe(true);
  });

  it('rejette un set 5-2 — score illégal', () => {
    const result = predict('home', [{ home: 5, away: 2 }, { home: 6, away: 3 }]);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('Set 1'))).toBe(true);
  });

  it('rejette un set 9-0 — score impossible', () => {
    const result = predict('home', [{ home: 9, away: 0 }, { home: 6, away: 3 }]);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('Set 1'))).toBe(true);
  });

  it('rejette un set 6-6 — il faut jouer le tiebreak', () => {
    const result = predict('home', [{ home: 6, away: 6 }, { home: 6, away: 3 }]);
    expect(result.valid).toBe(false);
  });

  it('rejette un set 5-5 — score illégal', () => {
    const result = predict('home', [{ home: 5, away: 5 }, { home: 6, away: 3 }]);
    expect(result.valid).toBe(false);
  });

  it('rejette un set 0-0 — non dans la liste valide', () => {
    const result = predict('home', [{ home: 0, away: 0 }, { home: 6, away: 3 }]);
    expect(result.valid).toBe(false);
  });

  it('inclut le numéro du set dans le message d\'erreur', () => {
    const result = predict('home', [{ home: 6, away: 3 }, { home: 5, away: 2 }]);
    expect(result.errors.some((e) => e.includes('Set 2'))).toBe(true);
  });
});

// ─── Nombre de sets ───────────────────────────────────────────────────────────

describe('TennisPredictionValidator — nombre de sets', () => {
  it('accepte 2 sets (minimum légal)', () => {
    const result = predict('home', [{ home: 6, away: 3 }, { home: 6, away: 2 }]);
    expect(result.valid).toBe(true);
  });

  it('accepte 3 sets', () => {
    const result = predict('home', [{ home: 6, away: 3 }, { home: 3, away: 6 }, { home: 6, away: 4 }]);
    expect(result.valid).toBe(true);
  });

  it('accepte 5 sets (Grand Chelem hommes)', () => {
    const result = predict('home', [
      { home: 6, away: 3 }, { home: 3, away: 6 },
      { home: 6, away: 4 }, { home: 4, away: 6 },
      { home: 7, away: 5 },
    ]);
    expect(result.valid).toBe(true);
  });

  it('rejette 1 seul set — minimum est 2', () => {
    const result = predict('home', [{ home: 6, away: 3 }]);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('sets must have'))).toBe(true);
  });

  it('rejette 6 sets — maximum est 5', () => {
    const result = predict('home', [
      { home: 6, away: 3 }, { home: 6, away: 3 },
      { home: 6, away: 3 }, { home: 6, away: 3 },
      { home: 6, away: 3 }, { home: 6, away: 3 },
    ]);
    expect(result.valid).toBe(false);
  });

  it('rejette sets absents du payload', () => {
    const result = validator.validate({ winner: 'home' });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('sets is required'))).toBe(true);
  });
});

// ─── Cohérence winner / sets remportés ────────────────────────────────────────

describe('TennisPredictionValidator — cohérence winner/sets', () => {
  it('accepte winner=home quand home remporte plus de sets (6-3, 6-2)', () => {
    const result = predict('home', [{ home: 6, away: 3 }, { home: 6, away: 2 }]);
    expect(result.valid).toBe(true);
  });

  it('accepte winner=away quand away remporte plus de sets (3-6, 4-6)', () => {
    const result = predict('away', [{ home: 3, away: 6 }, { home: 4, away: 6 }]);
    expect(result.valid).toBe(true);
  });

  it('accepte winner=home sur 3 sets (6-3, 3-6, 7-5)', () => {
    const result = predict('home', [{ home: 6, away: 3 }, { home: 3, away: 6 }, { home: 7, away: 5 }]);
    expect(result.valid).toBe(true);
  });

  it('rejette winner=home quand away remporte plus de sets (0-6, 0-6)', () => {
    const result = predict('home', [{ home: 0, away: 6 }, { home: 0, away: 6 }]);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('winner is "home"') && e.includes('did not win more sets'))).toBe(true);
  });

  it('rejette winner=away quand home remporte plus de sets (6-0, 6-0)', () => {
    const result = predict('away', [{ home: 6, away: 0 }, { home: 6, away: 1 }]);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('winner is "away"') && e.includes('did not win more sets'))).toBe(true);
  });

  it('rejette un winner absent du payload', () => {
    const result = validator.validate({ sets: [{ home: 6, away: 3 }, { home: 6, away: 2 }] });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('winner is required'))).toBe(true);
  });

  it('rejette une valeur winner invalide (ex: "draw")', () => {
    const result = predict('draw', [{ home: 6, away: 3 }, { home: 6, away: 2 }]);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('winner must be'))).toBe(true);
  });
});

// ─── Happy path — match complet valide ───────────────────────────────────────

describe('TennisPredictionValidator — happy path', () => {
  it('valide un match en 2 sets gagnés par home (6-4, 7-5)', () => {
    const result = predict('home', [{ home: 6, away: 4 }, { home: 7, away: 5 }]);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('valide un match en 3 sets avec tiebreak au 3e set (6-3, 3-6, 7-6)', () => {
    const result = predict('home', [{ home: 6, away: 3 }, { home: 3, away: 6 }, { home: 7, away: 6 }]);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('retourne valid=true et errors=[] pour un prono correct', () => {
    const result = predict('away', [{ home: 1, away: 6 }, { home: 2, away: 6 }]);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });
});
