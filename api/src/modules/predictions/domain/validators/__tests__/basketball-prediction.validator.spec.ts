/**
 * US-048 — BasketballPredictionValidator : scores valides + égalité impossible
 * Niveau : TU — fonction pure, zéro DB, zéro NestJS
 */
import { BasketballPredictionValidator } from '../basketball-prediction.validator';

const validator = new BasketballPredictionValidator();

function predict(homeScore: number, awayScore: number) {
  return validator.validate({ homeScore, awayScore });
}

// ─── Scores de base ───────────────────────────────────────────────────────────

describe('BasketballPredictionValidator — scores de base', () => {
  it('accepte un score 90-85', () => {
    expect(predict(90, 85).valid).toBe(true);
  });

  it('accepte un score 110-98', () => {
    expect(predict(110, 98).valid).toBe(true);
  });

  it('accepte un score 1-0 (peu probable mais légal)', () => {
    expect(predict(1, 0).valid).toBe(true);
  });

  it('rejette homeScore absent', () => {
    const result = validator.validate({ awayScore: 85 });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('homeScore is required'))).toBe(true);
  });

  it('rejette awayScore absent', () => {
    const result = validator.validate({ homeScore: 90 });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('awayScore is required'))).toBe(true);
  });

  it('rejette homeScore négatif', () => {
    expect(predict(-1, 85).valid).toBe(false);
  });

  it('rejette awayScore négatif', () => {
    expect(predict(90, -1).valid).toBe(false);
  });

  it('rejette homeScore non entier (1.5)', () => {
    const result = validator.validate({ homeScore: 1.5, awayScore: 85 });
    expect(result.valid).toBe(false);
  });
});

// ─── Égalité impossible ───────────────────────────────────────────────────────

describe('BasketballPredictionValidator — égalité impossible', () => {
  it('rejette score 90-90 — le basket ne peut pas finir à égalité', () => {
    expect(predict(90, 90).valid).toBe(false);
  });

  it('rejette score 0-0 — égalité ET scores vides', () => {
    expect(predict(0, 0).valid).toBe(false);
  });

  it('rejette score 100-100', () => {
    expect(predict(100, 100).valid).toBe(false);
  });

  it('retourne un message d\'erreur explicite sur l\'égalité impossible', () => {
    const result = predict(90, 90);
    expect(result.errors.some((e) => e.toLowerCase().includes('draw'))).toBe(true);
  });
});

// ─── Happy path ───────────────────────────────────────────────────────────────

describe('BasketballPredictionValidator — happy path', () => {
  it('retourne valid=true et errors=[] pour un score 102-99', () => {
    const result = predict(102, 99);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });
});
