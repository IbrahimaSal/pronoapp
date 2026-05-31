export const spacing = {
  xs:  4,
  sm:  8,
  md:  12,
  lg:  16,
  xl:  24,
  xxl: 32,

  // Aliases numériques rétrocompatibilité
  0: 0, 1: 4, 2: 8, 3: 12, 4: 16, 5: 20,
  6: 24, 7: 28, 8: 32, 9: 36, 10: 40, 12: 48, 16: 64, 20: 80,
} as const;

export const radius = {
  sm:   6,
  md:   9,
  lg:   14,
  xl:   20,
  full: 9999,

  // Alias rétrocompatibilité
  none: 0, base: 8,
} as const;

export type Spacing = typeof spacing;
export type Radius  = typeof radius;
