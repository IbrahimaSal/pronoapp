import { BadgeRarity } from '@prisma/client';

export interface SeedBadge {
  name: string;
  description: string;
  iconUrl: string | null;
  sportSlug: string | null;
  condition: Record<string, any>;
  rarity: BadgeRarity;
}

export const SEED_BADGES: SeedBadge[] = [
  // ── Global badges ──
  {
    name: 'First Blood',
    description: 'Make your first prediction',
    iconUrl: null,
    sportSlug: null,
    condition: { type: 'predictions_count', threshold: 1 },
    rarity: 'COMMON',
  },
  {
    name: 'Regular',
    description: 'Make 50 predictions',
    iconUrl: null,
    sportSlug: null,
    condition: { type: 'predictions_count', threshold: 50 },
    rarity: 'COMMON',
  },
  {
    name: 'Oracle',
    description: 'Prédire exactement le score 3 fois de suite',
    iconUrl: null,
    sportSlug: null,
    condition: { type: 'consecutive_exact_scores', threshold: 3 },
    rarity: 'EPIC',
  },
  {
    name: 'Early Bird',
    description: 'Soumettre un pronostic plus de 72h avant le match',
    iconUrl: null,
    sportSlug: null,
    condition: { type: 'early_bird', hours: 72 },
    rarity: 'COMMON',
  },
  {
    name: 'Légendaire',
    description: '???',
    iconUrl: null,
    sportSlug: null,
    condition: { type: 'secret', threshold: 100 },
    rarity: 'LEGENDARY',
  },
  {
    name: 'Sharpshooter',
    description: 'Get 10 correct predictions in a row',
    iconUrl: null,
    sportSlug: null,
    condition: { type: 'streak', threshold: 10 },
    rarity: 'RARE',
  },
  {
    name: 'Unstoppable',
    description: 'Get 25 correct predictions in a row',
    iconUrl: null,
    sportSlug: null,
    condition: { type: 'streak', threshold: 25 },
    rarity: 'LEGENDARY',
  },
  {
    name: 'Social Butterfly',
    description: 'Join 5 leagues',
    iconUrl: null,
    sportSlug: null,
    condition: { type: 'leagues_joined', threshold: 5 },
    rarity: 'COMMON',
  },
  {
    name: 'League Leader',
    description: 'Finish #1 in a league',
    iconUrl: null,
    sportSlug: null,
    condition: { type: 'league_rank', threshold: 1 },
    rarity: 'RARE',
  },

  // ── Football badges ──
  {
    name: 'Sniper',
    description: 'Prédire exactement 10 scores de matchs de football',
    iconUrl: null,
    sportSlug: 'football',
    condition: { type: 'exact_score_count', threshold: 10 },
    rarity: 'RARE',
  },
  {
    name: 'Football Guru',
    description: 'Get 100 correct football predictions',
    iconUrl: null,
    sportSlug: 'football',
    condition: { type: 'correct_predictions', threshold: 100 },
    rarity: 'EPIC',
  },

  // ── Tennis badge ──
  {
    name: 'Tennis Ace',
    description: 'Get 50 correct tennis predictions',
    iconUrl: null,
    sportSlug: 'tennis',
    condition: { type: 'correct_predictions', threshold: 50 },
    rarity: 'EPIC',
  },
];
