const COUNTRY_MAP: Record<string, { flag: string; fr: string }> = {
  France:          { flag: '🇫🇷', fr: 'France' },
  Germany:         { flag: '🇩🇪', fr: 'Allemagne' },
  Spain:           { flag: '🇪🇸', fr: 'Espagne' },
  Italy:           { flag: '🇮🇹', fr: 'Italie' },
  England:         { flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', fr: 'Angleterre' },
  Portugal:        { flag: '🇵🇹', fr: 'Portugal' },
  Netherlands:     { flag: '🇳🇱', fr: 'Pays-Bas' },
  Austria:         { flag: '🇦🇹', fr: 'Autriche' },
  Belgium:         { flag: '🇧🇪', fr: 'Belgique' },
  Switzerland:     { flag: '🇨🇭', fr: 'Suisse' },
  Turkey:          { flag: '🇹🇷', fr: 'Turquie' },
  Greece:          { flag: '🇬🇷', fr: 'Grèce' },
  Russia:          { flag: '🇷🇺', fr: 'Russie' },
  Poland:          { flag: '🇵🇱', fr: 'Pologne' },
  Brazil:          { flag: '🇧🇷', fr: 'Brésil' },
  Argentina:       { flag: '🇦🇷', fr: 'Argentine' },
  Mexico:          { flag: '🇲🇽', fr: 'Mexique' },
  USA:             { flag: '🇺🇸', fr: 'États-Unis' },
  Japan:           { flag: '🇯🇵', fr: 'Japon' },
  'South Korea':   { flag: '🇰🇷', fr: 'Corée du Sud' },
  Morocco:         { flag: '🇲🇦', fr: 'Maroc' },
  Senegal:         { flag: '🇸🇳', fr: 'Sénégal' },
  Nigeria:         { flag: '🇳🇬', fr: 'Nigeria' },
  World:           { flag: '🌍', fr: 'International' },
  Europe:          { flag: '🇪🇺', fr: 'Europe' },
  UEFA:            { flag: '🇪🇺', fr: 'UEFA' },
  Africa:          { flag: '🌍', fr: 'Afrique' },
  'South America': { flag: '🌎', fr: 'Amérique du Sud' },
  CONMEBOL:        { flag: '🌎', fr: 'CONMEBOL' },
  Asia:            { flag: '🌏', fr: 'Asie' },
};

export function countryLabel(country: string | null | undefined): string {
  if (!country) return '—';
  const entry = COUNTRY_MAP[country];
  return entry ? `${entry.flag} ${entry.fr}` : country;
}

const SPORT_MAP: Record<string, string> = {
  football:   'Football',
  basketball: 'Basket',
  tennis:     'Tennis',
};

export function sportLabel(slug: string | null | undefined): string {
  if (!slug) return '';
  return SPORT_MAP[slug.toLowerCase()] ?? slug;
}
