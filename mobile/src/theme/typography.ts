// Outfit (UI) et DM Mono (scores) — à installer via react-native.config.js
// Fallback système si les polices ne sont pas liées
const FONT_UI   = 'Outfit';
const FONT_MONO = 'DM Mono';

export const typography = {
  h1:      { fontSize: 24, fontWeight: '800' as const, fontFamily: FONT_UI },
  h2:      { fontSize: 18, fontWeight: '700' as const, fontFamily: FONT_UI },
  h3:      { fontSize: 15, fontWeight: '600' as const, fontFamily: FONT_UI },
  body:    { fontSize: 14, fontWeight: '400' as const, fontFamily: FONT_UI },
  caption: { fontSize: 11, fontWeight: '400' as const, fontFamily: FONT_UI },
  label:   { fontSize: 10, fontWeight: '700' as const, fontFamily: FONT_UI },
  mono:    { fontSize: 13, fontWeight: '800' as const, fontFamily: FONT_MONO },
  monoSm:  { fontSize: 10, fontWeight: '600' as const, fontFamily: FONT_MONO },

  // Aliases rétrocompatibilité
  fontSize: {
    xs: 11, sm: 13, base: 14, lg: 15, xl: 18,
    '2xl': 24, '3xl': 30, '4xl': 36, '5xl': 48,
  },
  fontWeight: {
    normal: '400' as const, medium: '500' as const,
    semibold: '600' as const, bold: '700' as const, extrabold: '800' as const,
  },
  lineHeight: { tight: 1.2, normal: 1.5, relaxed: 1.75 },
} as const;

export type Typography = typeof typography;
