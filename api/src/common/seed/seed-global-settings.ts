export interface SeedGlobalSetting {
  key: string;
  value: unknown;
  label: string;
  description: string;
  category: string;
  valueType: 'integer' | 'boolean' | 'decimal' | 'select';
  minValue?: unknown;
  maxValue?: unknown;
  options?: unknown;
  isPublic: boolean;
}

export const SEED_GLOBAL_SETTINGS: SeedGlobalSetting[] = [
  { key: 'scoring.streak_reset_on_miss', value: true, label: 'Streak se remet à 0 sur prono raté', description: 'Le streak de pronos corrects est réinitialisé dès qu\'un prono est incorrect.', category: 'scoring', valueType: 'boolean', isPublic: true },
  { key: 'scoring.streak_cross_sport', value: true, label: 'Streak cross-sports', description: 'Le streak prend en compte tous les sports, pas uniquement un sport spécifique.', category: 'scoring', valueType: 'boolean', isPublic: true },
  { key: 'scoring.odds_multiplier_enabled', value: true, label: 'Multiplicateurs de cote actifs', description: 'Active les multiplicateurs de points basés sur les cotes du match.', category: 'scoring', valueType: 'boolean', isPublic: true },
  { key: 'scoring.early_bird_enabled', value: true, label: 'Bonus Early Bird actifs', description: 'Active les bonus pour les pronos soumis longtemps avant le match.', category: 'scoring', valueType: 'boolean', isPublic: true },
  { key: 'scoring.penalty_enabled', value: true, label: 'Malus activés', description: 'Active les malus de points (score inversé, grosse erreur…).', category: 'scoring', valueType: 'boolean', isPublic: true },
  { key: 'scoring.points_floor', value: 0, label: 'Score minimum (floor)', description: 'Le score total d\'un joueur ne peut jamais descendre sous cette valeur.', category: 'scoring', valueType: 'integer', minValue: -100, maxValue: 0, isPublic: true },
  { key: 'game.max_scorers_predicted', value: 3, label: 'Buteurs prédictibles par match', description: 'Nombre maximum de buteurs qu\'un joueur peut prédire par match.', category: 'game', valueType: 'integer', minValue: 1, maxValue: 10, isPublic: true },
  { key: 'game.max_leagues_per_user', value: 10, label: 'Ligues max par utilisateur', description: 'Nombre maximum de ligues auxquelles un utilisateur peut appartenir.', category: 'game', valueType: 'integer', minValue: 1, maxValue: 50, isPublic: true },
  { key: 'game.prediction_close_minutes', value: 5, label: 'Fermeture pronos avant match', description: 'Fermeture des pronos X minutes avant le coup d\'envoi.', category: 'game', valueType: 'integer', minValue: 0, maxValue: 60, isPublic: true },
  { key: 'game.live_scoring_enabled', value: true, label: 'Points provisoires pendant les matchs', description: 'Affiche les points provisoires en cours de match.', category: 'game', valueType: 'boolean', isPublic: true },
  { key: 'limits.max_members_per_league', value: 50, label: 'Membres max par ligue (global)', description: 'Nombre maximum de membres par ligue (valeur globale, écrasable par ligue).', category: 'limits', valueType: 'integer', minValue: 2, maxValue: 500, isPublic: true },
  { key: 'features.buteurs_enabled', value: true, label: 'Module prédiction buteurs', description: 'Active le module de prédiction de buteurs dans le formulaire.', category: 'features', valueType: 'boolean', isPublic: true },
  { key: 'features.cartons_enabled', value: true, label: 'Module prédiction cartons', description: 'Active le module de prédiction de cartons dans le formulaire.', category: 'features', valueType: 'boolean', isPublic: true },
  { key: 'features.notifications_enabled', value: true, label: 'Notifications push', description: 'Active les notifications push pour les matchs et résultats.', category: 'features', valueType: 'boolean', isPublic: false },
];
