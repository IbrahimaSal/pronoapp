/**
 * US-048 — FootballPredictionValidator : règles métier inter-champs
 * Niveau : TU — fonction pure, zéro DB, zéro NestJS
 */
import { FootballPredictionValidator } from '../football-prediction.validator';

const validator = new FootballPredictionValidator();

function predict(homeScore: number, awayScore: number, bonus?: Record<string, any>) {
  return validator.validate({ homeScore, awayScore, ...(bonus ? { bonus_predictions: bonus } : {}) });
}

// ─── Règles de base (régression) ─────────────────────────────────────────────

describe('FootballPredictionValidator — scores de base', () => {
  it('accepte un score 2-1 sans bonus', () => {
    expect(predict(2, 1).valid).toBe(true);
  });

  it('accepte un score 0-0 sans champs bonus', () => {
    expect(predict(0, 0).valid).toBe(true);
  });

  it('rejette homeScore absent', () => {
    const result = validator.validate({ awayScore: 1 });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('homeScore is required'))).toBe(true);
  });

  it('rejette awayScore négatif', () => {
    const result = validator.validate({ homeScore: 1, awayScore: -1 });
    expect(result.valid).toBe(false);
  });
});

// ─── Score 0-0 et champs buteur ───────────────────────────────────────────────

describe('FootballPredictionValidator — score 0-0 incompatible avec bonus buteur', () => {
  it('rejette score 0-0 avec firstScorer.team renseigné', () => {
    const result = predict(0, 0, { firstScorer: { team: 'home', name: '' } });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('0-0'))).toBe(true);
  });

  it('rejette score 0-0 avec firstScorer.name renseigné', () => {
    const result = predict(0, 0, { firstScorer: { team: null, name: 'Mbappé' } });
    expect(result.valid).toBe(false);
  });

  it('rejette score 0-0 avec firstGoalWindow renseigné', () => {
    const result = predict(0, 0, { firstGoalWindow: '0–15' });
    expect(result.valid).toBe(false);
  });

  it('rejette score 0-0 avec anytimeScorer ayant une équipe', () => {
    const result = predict(0, 0, { anytimeScorers: [{ team: 'home', name: '' }] });
    expect(result.valid).toBe(false);
  });

  it('accepte score 0-0 avec bonus_predictions entièrement vide', () => {
    const result = predict(0, 0, {
      firstScorer: { team: null, name: '' },
      anytimeScorers: [],
      redCard: { enabled: false, team: null },
      firstGoalWindow: null,
    });
    expect(result.valid).toBe(true);
  });
});

// ─── firstScorer : cohérence name/team ───────────────────────────────────────

describe('FootballPredictionValidator — firstScorer.name exige firstScorer.team', () => {
  it('rejette firstScorer.name renseigné sans firstScorer.team', () => {
    const result = predict(2, 1, { firstScorer: { team: null, name: 'Benzema' } });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('firstScorer.team is required'))).toBe(true);
  });

  it('accepte firstScorer.name + firstScorer.team tous deux renseignés', () => {
    const result = predict(2, 1, { firstScorer: { team: 'home', name: 'Benzema' } });
    expect(result.valid).toBe(true);
  });

  it('accepte firstScorer.team sans firstScorer.name (nom optionnel)', () => {
    const result = predict(2, 1, { firstScorer: { team: 'away', name: '' } });
    expect(result.valid).toBe(true);
  });
});

// ─── firstScorer.team cohérent avec le score ─────────────────────────────────

describe('FootballPredictionValidator — firstScorer.team cohérent avec le score', () => {
  it('rejette firstScorer.team=home quand homeScore=0', () => {
    const result = predict(0, 2, { firstScorer: { team: 'home', name: '' } });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('firstScorer.team cannot be "home"'))).toBe(true);
  });

  it('rejette firstScorer.team=away quand awayScore=0', () => {
    const result = predict(2, 0, { firstScorer: { team: 'away', name: '' } });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('firstScorer.team cannot be "away"'))).toBe(true);
  });

  it('accepte firstScorer.team=home quand homeScore=2', () => {
    const result = predict(2, 0, { firstScorer: { team: 'home', name: '' } });
    expect(result.valid).toBe(true);
  });
});

// ─── firstGoalWindow exige au moins un but ────────────────────────────────────

describe('FootballPredictionValidator — firstGoalWindow exige total > 0', () => {
  it('rejette firstGoalWindow renseigné avec score 0-0', () => {
    const result = predict(0, 0, { firstGoalWindow: '0–15' });
    expect(result.valid).toBe(false);
  });

  it('accepte firstGoalWindow renseigné avec score 1-0', () => {
    const result = predict(1, 0, { firstGoalWindow: '0–15', firstScorer: { team: 'home', name: '' } });
    expect(result.valid).toBe(true);
  });

  it('accepte firstGoalWindow renseigné avec score 0-1', () => {
    const result = predict(0, 1, { firstGoalWindow: '16–30', firstScorer: { team: 'away', name: '' } });
    expect(result.valid).toBe(true);
  });
});

// ─── redCard.enabled exige redCard.team ───────────────────────────────────────

describe('FootballPredictionValidator — redCard.enabled exige redCard.team', () => {
  it('rejette redCard.enabled=true sans redCard.team', () => {
    const result = predict(2, 1, { redCard: { enabled: true, team: null } });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('redCard.team is required'))).toBe(true);
  });

  it('accepte redCard.enabled=true avec redCard.team=home', () => {
    const result = predict(2, 1, { redCard: { enabled: true, team: 'home' } });
    expect(result.valid).toBe(true);
  });

  it('accepte redCard.enabled=false sans redCard.team (toggle off)', () => {
    const result = predict(2, 1, { redCard: { enabled: false, team: null } });
    expect(result.valid).toBe(true);
  });
});

// ─── Happy path — prono valide avec bonus complets ────────────────────────────

describe('FootballPredictionValidator — happy path', () => {
  it('valide un prono 2-1 avec premier buteur équipe home et fenêtre 0–15', () => {
    const result = predict(2, 1, {
      firstScorer: { team: 'home', name: 'Mbappe' },
      firstGoalWindow: '0–15',
      redCard: { enabled: false, team: null },
    });
    expect(result.valid).toBe(true);
  });

  it('retourne valid=true et errors=[] pour un prono complet correct', () => {
    const result = predict(3, 1, {
      firstScorer: { team: 'home', name: '' },
      anytimeScorers: [{ team: 'away', name: '' }],
      redCard: { enabled: true, team: 'away' },
      firstGoalWindow: '31–45',
      penalty: true,
      ownGoal: false,
    });
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });
});
