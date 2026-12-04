import { countries, terms, competitions, rounds } from './fr';

// Lookup insensible à la casse — construit une fois au démarrage.
const competitionsLower: Record<string, string> = Object.fromEntries(
  Object.entries(competitions).map(([k, v]) => [k.toLowerCase(), v]),
);

// Traduit un nom de nation (équipe nationale). Fallback = nom original.
export function translateCountry(name: string): string {
  if (!name) return name;
  return countries[name] ?? name;
}

// Traduit un nom de compétition (insensible à la casse). Fallback = nom original.
export function translateCompetition(name: string): string {
  if (!name) return name;
  return competitions[name] ?? competitionsLower[name.toLowerCase()] ?? name;
}

// Traduit un slug de tour/stade (football-data.org). Fallback = slug original.
export function translateRound(slug: string): string {
  if (!slug) return slug;
  return rounds[slug] ?? slug;
}

// Traduit un terme métier. Fallback = clé.
export function t(key: string): string {
  return terms[key] ?? key;
}
