import { RuleCategory } from '@prisma/client';

export interface SeedScoringRule {
  key: string;
  label: string;
  description: string;
  category: RuleCategory;
  defaultPoints: number;
  minPoints: number;
  maxPoints: number;
  evaluator: string;
  evaluatorConfig?: Record<string, unknown>;
  requiresInput?: boolean;
  inputType?: string;
  isDefault?: boolean;
  isEnabled?: boolean;
  sportSlug: string | null;
  displayOrder: number;
}

// ─── Football BASE (8) ───────────────────────────────────────────────────────

const FOOTBALL_BASE: SeedScoringRule[] = [
  { key: 'football_correct_winner', label: 'Vainqueur correct', description: "L'équipe prédite gagnante a gagné, ou nul prédit = nul réel.", category: 'BASE', defaultPoints: 30, minPoints: 10, maxPoints: 100, evaluator: 'correct_winner', sportSlug: 'football', displayOrder: 1 },
  { key: 'football_exact_score', label: 'Score exact', description: 'Score domicile ET extérieur identiques au résultat.', category: 'BASE', defaultPoints: 50, minPoints: 20, maxPoints: 200, evaluator: 'exact_score', sportSlug: 'football', displayOrder: 2 },
  { key: 'football_correct_goal_diff', label: 'Écart exact', description: 'La différence de buts prédite = différence réelle.', category: 'BASE', defaultPoints: 25, minPoints: 5, maxPoints: 100, evaluator: 'exact_goal_diff', sportSlug: 'football', displayOrder: 3 },
  { key: 'football_btts', label: 'Les deux équipes marquent', description: 'Both Teams To Score — les deux équipes marquent au moins 1 but.', category: 'BASE', defaultPoints: 15, minPoints: 5, maxPoints: 50, evaluator: 'btts', sportSlug: 'football', displayOrder: 4 },
  { key: 'football_over_2_5', label: 'Plus de 2.5 buts', description: 'Total buts du match > 2.', category: 'BASE', defaultPoints: 15, minPoints: 5, maxPoints: 50, evaluator: 'over_x_goals', evaluatorConfig: { threshold: 2 }, isDefault: false, isEnabled: false, sportSlug: 'football', displayOrder: 5 },
  { key: 'football_under_2_5', label: 'Moins de 2.5 buts', description: 'Total buts du match ≤ 2.', category: 'BASE', defaultPoints: 15, minPoints: 5, maxPoints: 50, evaluator: 'under_x_goals', evaluatorConfig: { threshold: 2 }, isDefault: false, isEnabled: false, sportSlug: 'football', displayOrder: 6 },
  { key: 'football_correct_ht_winner', label: 'Vainqueur mi-temps', description: "L'équipe menant à la mi-temps correspond au prono mi-temps.", category: 'BASE', defaultPoints: 20, minPoints: 5, maxPoints: 75, evaluator: 'correct_ht_winner', sportSlug: 'football', displayOrder: 7 },
  { key: 'football_exact_ht_score', label: 'Score mi-temps exact', description: 'Score exact à la mi-temps.', category: 'BASE', defaultPoints: 35, minPoints: 10, maxPoints: 150, evaluator: 'exact_ht_score', sportSlug: 'football', displayOrder: 8 },
];

// ─── Basketball BASE (6) ──────────────────────────────────────────────────────

const BASKETBALL_BASE: SeedScoringRule[] = [
  { key: 'basketball_correct_winner', label: 'Vainqueur correct', description: 'Bonne équipe gagnante.', category: 'BASE', defaultPoints: 30, minPoints: 10, maxPoints: 100, evaluator: 'correct_winner', sportSlug: 'basketball', displayOrder: 1 },
  { key: 'basketball_exact_score', label: 'Score exact (±0)', description: 'Les deux scores exacts.', category: 'BASE', defaultPoints: 60, minPoints: 20, maxPoints: 200, evaluator: 'exact_score', sportSlug: 'basketball', displayOrder: 2 },
  { key: 'basketball_near_score_3', label: 'Score proche (±3 pts)', description: 'Chaque score à ±3 points du réel.', category: 'BASE', defaultPoints: 40, minPoints: 10, maxPoints: 150, evaluator: 'near_score', evaluatorConfig: { delta: 3 }, sportSlug: 'basketball', displayOrder: 3 },
  { key: 'basketball_exact_margin', label: 'Écart exact', description: 'Différence de points prédite = différence réelle.', category: 'BASE', defaultPoints: 30, minPoints: 10, maxPoints: 100, evaluator: 'exact_goal_diff', sportSlug: 'basketball', displayOrder: 4 },
  { key: 'basketball_margin_10', label: 'Écart dans ±10 pts', description: "Écart prédit dans les ±10 pts de l'écart réel.", category: 'BASE', defaultPoints: 20, minPoints: 5, maxPoints: 75, evaluator: 'margin_range', evaluatorConfig: { range: 10 }, sportSlug: 'basketball', displayOrder: 5 },
  { key: 'basketball_correct_ot', label: 'Prolongation correcte', description: "Prédit qu'il y aura prolongation et c'est le cas.", category: 'BASE', defaultPoints: 25, minPoints: 5, maxPoints: 75, evaluator: 'correct_ot', sportSlug: 'basketball', displayOrder: 6 },
];

// ─── Tennis BASE (5) ──────────────────────────────────────────────────────────

const TENNIS_BASE: SeedScoringRule[] = [
  { key: 'tennis_correct_winner', label: 'Vainqueur correct', description: 'Le bon joueur gagne.', category: 'BASE', defaultPoints: 30, minPoints: 10, maxPoints: 100, evaluator: 'correct_winner', sportSlug: 'tennis', displayOrder: 1 },
  { key: 'tennis_correct_sets_ratio', label: 'Score en sets correct', description: 'Ex: 2-0 prédit = 2-0 réel (peu importe le détail).', category: 'BASE', defaultPoints: 40, minPoints: 10, maxPoints: 150, evaluator: 'correct_sets_ratio', sportSlug: 'tennis', displayOrder: 2 },
  { key: 'tennis_exact_set_count', label: 'Nombre de sets exact', description: 'Nombre total de sets joués identique.', category: 'BASE', defaultPoints: 20, minPoints: 5, maxPoints: 75, evaluator: 'exact_set_count', sportSlug: 'tennis', displayOrder: 3 },
  { key: 'tennis_exact_set_score', label: 'Score de chaque set exact', description: 'Chaque set prédit exactement (6-4, 7-5…).', category: 'BASE', defaultPoints: 50, minPoints: 15, maxPoints: 200, evaluator: 'exact_set_score', sportSlug: 'tennis', displayOrder: 4 },
  { key: 'tennis_correct_tiebreak', label: 'Tie-break prédit', description: "Prédit qu'un set se jouera en tie-break et c'est le cas.", category: 'BASE', defaultPoints: 20, minPoints: 5, maxPoints: 75, evaluator: 'correct_tiebreak', sportSlug: 'tennis', displayOrder: 5 },
];

// ─── Football BONUS_MATCH (18) ────────────────────────────────────────────────

const FOOTBALL_BONUS_MATCH: SeedScoringRule[] = [
  // Buteurs (6)
  { key: 'football_first_scorer', label: '1er buteur', description: 'Le joueur prédit marque le 1er but du match.', category: 'BONUS_MATCH', defaultPoints: 40, minPoints: 10, maxPoints: 150, evaluator: 'first_scorer', requiresInput: true, inputType: 'player_name', sportSlug: 'football', displayOrder: 1 },
  { key: 'football_last_scorer', label: 'Dernier buteur', description: 'Le joueur prédit marque le dernier but du match.', category: 'BONUS_MATCH', defaultPoints: 35, minPoints: 10, maxPoints: 150, evaluator: 'last_scorer', requiresInput: true, inputType: 'player_name', sportSlug: 'football', displayOrder: 2 },
  { key: 'football_anytime_scorer', label: 'Buteur dans le match', description: 'Le joueur prédit marque à nimporte quel moment.', category: 'BONUS_MATCH', defaultPoints: 20, minPoints: 5, maxPoints: 75, evaluator: 'anytime_scorer', requiresInput: true, inputType: 'player_name', sportSlug: 'football', displayOrder: 3 },
  { key: 'football_scorer_count', label: 'Nombre de buteurs exact', description: 'Nombre de joueurs différents ayant marqué = prédit.', category: 'BONUS_MATCH', defaultPoints: 20, minPoints: 5, maxPoints: 75, evaluator: 'scorer_count', requiresInput: true, inputType: 'number', sportSlug: 'football', displayOrder: 4 },
  { key: 'football_brace', label: 'Doublé prédit', description: 'Le joueur prédit marque 2 buts ou plus dans le match.', category: 'BONUS_MATCH', defaultPoints: 45, minPoints: 10, maxPoints: 150, evaluator: 'brace_scorer', requiresInput: true, inputType: 'player_name', sportSlug: 'football', displayOrder: 5 },
  { key: 'football_hattrick', label: 'Triplé prédit', description: 'Le joueur prédit marque 3 buts ou plus.', category: 'BONUS_MATCH', defaultPoints: 80, minPoints: 20, maxPoints: 300, evaluator: 'hattrick_scorer', requiresInput: true, inputType: 'player_name', sportSlug: 'football', displayOrder: 6 },
  // Cartons (4)
  { key: 'football_red_card_match', label: 'Carton rouge dans le match', description: "Prédit qu'au moins un carton rouge sera distribué.", category: 'BONUS_MATCH', defaultPoints: 25, minPoints: 5, maxPoints: 100, evaluator: 'red_card_any', sportSlug: 'football', displayOrder: 7 },
  { key: 'football_red_card_team', label: 'Carton rouge équipe précise', description: "Prédit qu'une équipe spécifique reçoit un carton rouge.", category: 'BONUS_MATCH', defaultPoints: 35, minPoints: 10, maxPoints: 100, evaluator: 'red_card_team', requiresInput: true, inputType: 'team', sportSlug: 'football', displayOrder: 8 },
  { key: 'football_yellow_count_5plus', label: '5+ cartons jaunes', description: 'Au moins 5 cartons jaunes distribués.', category: 'BONUS_MATCH', defaultPoints: 20, minPoints: 5, maxPoints: 75, evaluator: 'yellow_count_range', evaluatorConfig: { min: 5 }, sportSlug: 'football', displayOrder: 9 },
  { key: 'football_player_carded', label: 'Joueur sanctionné', description: 'Un joueur précis reçoit au moins un carton.', category: 'BONUS_MATCH', defaultPoints: 30, minPoints: 5, maxPoints: 100, evaluator: 'player_carded', requiresInput: true, inputType: 'player_name', sportSlug: 'football', displayOrder: 10 },
  // Autres (8)
  { key: 'football_penalty_scored', label: 'Penalty transformé', description: 'Au moins un penalty est tiré et converti dans le match.', category: 'BONUS_MATCH', defaultPoints: 25, minPoints: 5, maxPoints: 75, evaluator: 'penalty_scored', sportSlug: 'football', displayOrder: 11 },
  { key: 'football_penalty_missed', label: 'Penalty raté', description: 'Au moins un penalty est raté ou arrêté.', category: 'BONUS_MATCH', defaultPoints: 30, minPoints: 5, maxPoints: 100, evaluator: 'penalty_missed', sportSlug: 'football', displayOrder: 12 },
  { key: 'football_own_goal', label: 'But contre son camp', description: 'Au moins un CSC dans le match.', category: 'BONUS_MATCH', defaultPoints: 35, minPoints: 5, maxPoints: 100, evaluator: 'own_goal', sportSlug: 'football', displayOrder: 13 },
  { key: 'football_clean_sheet_home', label: 'Clean sheet domicile', description: "L'équipe à domicile ne prend aucun but.", category: 'BONUS_MATCH', defaultPoints: 20, minPoints: 5, maxPoints: 75, evaluator: 'clean_sheet', evaluatorConfig: { side: 'home' }, sportSlug: 'football', displayOrder: 14 },
  { key: 'football_clean_sheet_away', label: 'Clean sheet extérieur', description: "L'équipe visiteuse ne prend aucun but.", category: 'BONUS_MATCH', defaultPoints: 25, minPoints: 5, maxPoints: 75, evaluator: 'clean_sheet', evaluatorConfig: { side: 'away' }, sportSlug: 'football', displayOrder: 15 },
  { key: 'football_comeback', label: 'Retournement de situation', description: "L'équipe était menée mais remporte le match.", category: 'BONUS_MATCH', defaultPoints: 50, minPoints: 10, maxPoints: 200, evaluator: 'comeback', sportSlug: 'football', displayOrder: 16 },
  { key: 'football_draw_after_lead', label: 'Nul après avoir mené', description: "L'équipe prédite pour gagner mène puis concède le nul.", category: 'BONUS_MATCH', defaultPoints: 40, minPoints: 10, maxPoints: 150, evaluator: 'draw_after_lead', sportSlug: 'football', displayOrder: 17 },
  { key: 'football_minute_first_goal', label: 'Tranche horaire 1er but', description: 'Prédit dans quelle tranche de 15 min tombe le 1er but.', category: 'BONUS_MATCH', defaultPoints: 30, minPoints: 5, maxPoints: 100, evaluator: 'first_goal_window', requiresInput: true, inputType: 'time_window', evaluatorConfig: { windows: ['0-15', '16-30', '31-45', '46-60', '61-75', '76-90', 'no_goal'] }, sportSlug: 'football', displayOrder: 18 },
];

// ─── Basketball BONUS_MATCH (3) ───────────────────────────────────────────────

const BASKETBALL_BONUS_MATCH: SeedScoringRule[] = [
  { key: 'basketball_top_scorer', label: 'Meilleur marqueur', description: 'Joueur prédit avec le plus de points dans le match.', category: 'BONUS_MATCH', defaultPoints: 35, minPoints: 10, maxPoints: 150, evaluator: 'top_scorer', requiresInput: true, inputType: 'player_name', sportSlug: 'basketball', displayOrder: 1 },
  { key: 'basketball_overtime', label: 'Prolongation', description: 'Le match se joue en overtime.', category: 'BONUS_MATCH', defaultPoints: 25, minPoints: 5, maxPoints: 75, evaluator: 'overtime', sportSlug: 'basketball', displayOrder: 2 },
  { key: 'basketball_blowout', label: 'Victoire écrasante', description: 'Écart de 20+ points, prédit avant.', category: 'BONUS_MATCH', defaultPoints: 20, minPoints: 5, maxPoints: 75, evaluator: 'blowout', evaluatorConfig: { margin: 20 }, sportSlug: 'basketball', displayOrder: 3 },
];

// ─── Tennis BONUS_MATCH (3) ───────────────────────────────────────────────────

const TENNIS_BONUS_MATCH: SeedScoringRule[] = [
  { key: 'tennis_bagel', label: 'Bagel (6-0)', description: 'Un set se termine 6-0 dans le match.', category: 'BONUS_MATCH', defaultPoints: 40, minPoints: 10, maxPoints: 150, evaluator: 'bagel', sportSlug: 'tennis', displayOrder: 1 },
  { key: 'tennis_early_retirement', label: 'Abandon', description: 'Un joueur abandonne pendant le match.', category: 'BONUS_MATCH', defaultPoints: 20, minPoints: 5, maxPoints: 75, evaluator: 'retirement', sportSlug: 'tennis', displayOrder: 2 },
  { key: 'tennis_match_duration_range', label: 'Durée du match', description: 'La durée totale tombe dans une tranche prédite.', category: 'BONUS_MATCH', defaultPoints: 25, minPoints: 5, maxPoints: 75, evaluator: 'duration_range', requiresInput: true, inputType: 'time_window', sportSlug: 'tennis', displayOrder: 3 },
];

// ─── BONUS_META (11 cross-sport) ──────────────────────────────────────────────

const BONUS_META: SeedScoringRule[] = [
  { key: 'meta_early_bird_72h', label: 'Early Bird +72h', description: 'Prono soumis > 72h avant le match.', category: 'BONUS_META', defaultPoints: 20, minPoints: 5, maxPoints: 75, evaluator: 'early_bird', evaluatorConfig: { hours: 72 }, sportSlug: null, displayOrder: 1 },
  { key: 'meta_early_bird_24h', label: 'Early Bird +24h', description: 'Prono soumis entre 24h et 72h avant le match.', category: 'BONUS_META', defaultPoints: 10, minPoints: 2, maxPoints: 50, evaluator: 'early_bird', evaluatorConfig: { hours: 24, maxHours: 72 }, sportSlug: null, displayOrder: 2 },
  { key: 'meta_early_bird_1h', label: 'Early Bird +1h', description: 'Prono soumis entre 1h et 24h avant le match.', category: 'BONUS_META', defaultPoints: 5, minPoints: 1, maxPoints: 25, evaluator: 'early_bird', evaluatorConfig: { hours: 1, maxHours: 24 }, sportSlug: null, displayOrder: 3 },
  { key: 'meta_streak_3', label: 'Série de 3', description: '3 pronos corrects consécutifs (vainqueur au minimum).', category: 'BONUS_META', defaultPoints: 15, minPoints: 5, maxPoints: 75, evaluator: 'streak', evaluatorConfig: { count: 3 }, sportSlug: null, displayOrder: 4 },
  { key: 'meta_streak_5', label: 'Série de 5', description: '5 pronos corrects consécutifs.', category: 'BONUS_META', defaultPoints: 30, minPoints: 10, maxPoints: 100, evaluator: 'streak', evaluatorConfig: { count: 5 }, sportSlug: null, displayOrder: 5 },
  { key: 'meta_streak_10', label: 'Série de 10', description: '10 pronos corrects consécutifs.', category: 'BONUS_META', defaultPoints: 75, minPoints: 20, maxPoints: 200, evaluator: 'streak', evaluatorConfig: { count: 10 }, sportSlug: null, displayOrder: 6 },
  { key: 'meta_streak_20', label: 'Série légendaire', description: '20 pronos corrects consécutifs.', category: 'BONUS_META', defaultPoints: 200, minPoints: 50, maxPoints: 500, evaluator: 'streak', evaluatorConfig: { count: 20 }, sportSlug: null, displayOrder: 7 },
  { key: 'meta_full_matchday', label: 'Journée complète', description: "Tous les matchs d'une journée de compétition pronostiqués (min 3).", category: 'BONUS_META', defaultPoints: 25, minPoints: 5, maxPoints: 100, evaluator: 'full_matchday', sportSlug: null, displayOrder: 8 },
  { key: 'meta_first_prediction_comp', label: 'Baptême de compétition', description: 'Premier prono sur une compétition donnée.', category: 'BONUS_META', defaultPoints: 10, minPoints: 2, maxPoints: 50, evaluator: 'first_prediction', sportSlug: null, displayOrder: 9 },
  { key: 'meta_upset_predicted', label: 'Prédiction choc', description: 'Vainqueur correct avec cote > 3.0.', category: 'BONUS_META', defaultPoints: 40, minPoints: 10, maxPoints: 150, evaluator: 'upset', evaluatorConfig: { odds_min: 3.0 }, sportSlug: null, displayOrder: 10 },
  { key: 'meta_jackpot', label: 'Jackpot', description: 'Score exact avec cote outsider > 5.0.', category: 'BONUS_META', defaultPoints: 100, minPoints: 25, maxPoints: 300, evaluator: 'jackpot', evaluatorConfig: { odds_min: 5.0 }, sportSlug: null, displayOrder: 11 },
];

// ─── MULTIPLIER (7 cross-sport) ───────────────────────────────────────────────

const MULTIPLIERS: SeedScoringRule[] = [
  { key: 'multiplier_odds_favorite', label: 'Favori écrasant', description: 'Cote prédite < 1.30 — ×0.8', category: 'MULTIPLIER', defaultPoints: 0, minPoints: 0, maxPoints: 0, evaluator: 'odds_multiplier', evaluatorConfig: { multiplier: 0.8, oddsMax: 1.29 }, sportSlug: null, displayOrder: 1 },
  { key: 'multiplier_odds_slight_fav', label: 'Léger favori', description: 'Cote 1.30–1.60 — ×1.0', category: 'MULTIPLIER', defaultPoints: 0, minPoints: 0, maxPoints: 0, evaluator: 'odds_multiplier', evaluatorConfig: { multiplier: 1.0, oddsMin: 1.30, oddsMax: 1.60 }, sportSlug: null, displayOrder: 2 },
  { key: 'multiplier_odds_balanced', label: 'Match équilibré', description: 'Cote 1.61–2.20 — ×1.3', category: 'MULTIPLIER', defaultPoints: 0, minPoints: 0, maxPoints: 0, evaluator: 'odds_multiplier', evaluatorConfig: { multiplier: 1.3, oddsMin: 1.61, oddsMax: 2.20 }, sportSlug: null, displayOrder: 3 },
  { key: 'multiplier_odds_outsider', label: 'Outsider', description: 'Cote 2.21–3.00 — ×1.6', category: 'MULTIPLIER', defaultPoints: 0, minPoints: 0, maxPoints: 0, evaluator: 'odds_multiplier', evaluatorConfig: { multiplier: 1.6, oddsMin: 2.21, oddsMax: 3.00 }, sportSlug: null, displayOrder: 4 },
  { key: 'multiplier_odds_big_upset', label: 'Gros coup', description: 'Cote 3.01–5.00 — ×2.0', category: 'MULTIPLIER', defaultPoints: 0, minPoints: 0, maxPoints: 0, evaluator: 'odds_multiplier', evaluatorConfig: { multiplier: 2.0, oddsMin: 3.01, oddsMax: 5.00 }, sportSlug: null, displayOrder: 5 },
  { key: 'multiplier_odds_miracle', label: 'Miracle', description: 'Cote > 5.00 — ×2.5', category: 'MULTIPLIER', defaultPoints: 0, minPoints: 0, maxPoints: 0, evaluator: 'odds_multiplier', evaluatorConfig: { multiplier: 2.5, oddsMin: 5.01 }, sportSlug: null, displayOrder: 6 },
  { key: 'multiplier_draw', label: 'Nul prédit', description: 'Nul prédit — ×1.4', category: 'MULTIPLIER', defaultPoints: 0, minPoints: 0, maxPoints: 0, evaluator: 'draw_multiplier', evaluatorConfig: { multiplier: 1.4 }, sportSlug: null, displayOrder: 7 },
];

// ─── PENALTY (3 cross-sport) ──────────────────────────────────────────────────

const PENALTIES: SeedScoringRule[] = [
  { key: 'penalty_exact_opposite', label: 'Score inversé', description: 'Score exact mais équipes inversées (ex: prédit 2-0, réel 0-2).', category: 'PENALTY', defaultPoints: -15, minPoints: -50, maxPoints: 0, evaluator: 'exact_opposite', sportSlug: null, displayOrder: 1 },
  { key: 'penalty_wrong_5_goals', label: 'Grosse erreur', description: 'Mauvais vainqueur ET écart de 5+ buts.', category: 'PENALTY', defaultPoints: -10, minPoints: -30, maxPoints: 0, evaluator: 'wrong_5_goals', sportSlug: null, displayOrder: 2 },
  { key: 'penalty_no_prediction', label: 'Forfait', description: 'Aucun prono soumis pour un match de sa ligue.', category: 'PENALTY', defaultPoints: -5, minPoints: -20, maxPoints: 0, evaluator: 'no_prediction', isDefault: false, sportSlug: null, displayOrder: 3 },
];

// ─── Export complet ───────────────────────────────────────────────────────────

export const SEED_SCORING_RULES: SeedScoringRule[] = [
  ...FOOTBALL_BASE,
  ...BASKETBALL_BASE,
  ...TENNIS_BASE,
  ...FOOTBALL_BONUS_MATCH,
  ...BASKETBALL_BONUS_MATCH,
  ...TENNIS_BONUS_MATCH,
  ...BONUS_META,
  ...MULTIPLIERS,
  ...PENALTIES,
];
