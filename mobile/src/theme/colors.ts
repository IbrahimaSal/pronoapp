export const colors = {
  // Fonds
  bg:      '#080c12',
  s1:      '#0f1520',
  s2:      '#161e2e',
  s3:      '#1e293b',
  border:  '#1e293b',
  borderL: '#2d3f57',

  // Texte
  t1: '#f1f5f9',
  t2: '#94a3b8',
  t3: '#4b5e78',

  // Accents
  cyan:   '#00e5ff',
  blue:   '#3b82f6',
  green:  '#22c55e',
  orange: '#f59e0b',
  red:    '#ef4444',
  purple: '#a78bfa',
  gold:   '#fbbf24',

  // Surfaces tintées
  cyanDim:   'rgba(0,229,255,0.12)',
  blueDim:   'rgba(59,130,246,0.12)',
  greenDim:  'rgba(34,197,94,0.12)',
  orangeDim: 'rgba(245,158,11,0.12)',
  redDim:    'rgba(239,68,68,0.12)',
  purpleDim: 'rgba(167,139,250,0.12)',

  // Bordures tintées
  cyanBorder:   'rgba(0,229,255,0.25)',
  blueBorder:   'rgba(59,130,246,0.3)',
  greenBorder:  'rgba(34,197,94,0.3)',
  orangeBorder: 'rgba(245,158,11,0.25)',
  redBorder:    'rgba(239,68,68,0.3)',
  purpleBorder: 'rgba(167,139,250,0.25)',

  // Utilitaires
  transparent: 'transparent',

  // Aliases rétrocompatibilité (pour les screens non encore migrés)
  primary:       '#00e5ff',
  secondary:     '#3b82f6',
  background:    '#080c12',
  surface:       '#161e2e',
  card:          '#161e2e',
  text:          '#f1f5f9',
  textSecondary: '#94a3b8',
  input:         '#1e293b',
  success:       '#22c55e',
  warning:       '#f59e0b',
  error:         '#ef4444',
  football:      '#3b82f6',
  basketball:    '#f59e0b',
  tennis:        '#22c55e',
} as const;

export type Colors = typeof colors;
