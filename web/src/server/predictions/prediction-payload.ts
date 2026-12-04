const SCORE = /^\d{1,2}$/;

export function parseScore(raw: unknown): number | null {
  if (typeof raw !== 'string') return null;
  const value = raw.trim();
  return SCORE.test(value) ? Number(value) : null;
}

type Side = 'home' | 'away';
type Bonus = Record<string, unknown>;

const NO_SCORER = { team: null, name: '' };

// Les champs buteurs incompatibles avec le score sont vidés comme le fait le formulaire du mobile : l'API refuse un
// buteur sur un 0-0 ou un premier buteur d'une équipe qui ne marque pas.
function coherentBonus(bonus: Bonus, homeScore: number, awayScore: number): Bonus {
  if (homeScore === 0 && awayScore === 0) {
    return {
      ...bonus,
      firstScorer: { ...NO_SCORER },
      anytimeScorers: Array.isArray(bonus.anytimeScorers)
        ? bonus.anytimeScorers.map(() => ({ ...NO_SCORER }))
        : bonus.anytimeScorers,
      firstGoalWindow: null,
    };
  }
  const goals: Record<Side, number> = { home: homeScore, away: awayScore };
  const firstScorerSide = (bonus.firstScorer as { team?: Side | null } | undefined)?.team;
  if (firstScorerSide && goals[firstScorerSide] === 0) {
    return { ...bonus, firstScorer: { ...NO_SCORER } };
  }
  return bonus;
}

// Pronostic complet à envoyer : l'API remplace tout le JSON, les prédictions bonus posées sur le mobile sont donc
// reprises de l'ancien pronostic.
export function buildPredictionPayload(
  homeScore: number,
  awayScore: number,
  existing: Record<string, unknown> | null,
): { homeScore: number; awayScore: number; bonus_predictions?: Bonus } {
  const bonus = existing?.bonus_predictions;
  if (!bonus || typeof bonus !== 'object') return { homeScore, awayScore };
  return { homeScore, awayScore, bonus_predictions: coherentBonus(bonus as Bonus, homeScore, awayScore) };
}
