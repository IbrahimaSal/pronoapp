// Suppressed suffixes: generic club designators that differ between providers
const SUFFIX_RE = /\b(fc|cf|afc|sc|sv|vfb|as|ss|ac|cp|us|ud|sd|rc|cd|rcd)\b\s*/gi;
// Leading numeric prefixes like "1." in "1. FC Köln"
const PREFIX_NUM_RE = /^\d+\.\s*/;

export function normalizeTeamName(name: string): string {
  if (!name) return '';
  return name
    .toLowerCase()
    .replace(/'/g, ' ')                 // apostrophes → space (d'Ivoire → d ivoire)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')   // strip combining diacritics (accents)
    .replace(PREFIX_NUM_RE, '')         // strip "1. " prefix
    .replace(SUFFIX_RE, '')             // strip club suffixes
    .replace(/[^a-z0-9\s-]/g, '')      // keep only alphanumeric, spaces, hyphens
    .replace(/\s+/g, ' ')
    .trim();
}

// Maps football-data.org normalized name → The Odds API normalized name.
// Only entries that survive normalisation differently between providers.
export const TEAM_NAME_OVERRIDES: Record<string, string> = {
  'united states':           'usa',
  'bayern munchen':          'bayern munich',    // "Bayern München" FD → "Bayern Munich" Odds API
  'korea republic':          'south korea',
  'cote d ivoire':           'ivory coast',   // "Côte d'Ivoire" → apostrophe→space → "cote d ivoire"
  'internazionale milano':   'inter milan',
  'wolverhampton wanderers': 'wolves',
  'atletico de madrid':      'atletico madrid',
  'real betis balompie':     'real betis',
  'deportivo alaves':        'alaves',
  'vitoria':                 'vitoria guimaraes',
  'newcastle united':        'newcastle',
  'nottingham forest':       'nottingham',
  'brighton hove albion':    'brighton',
  'sheffield united':        'sheffield',
  'west ham united':         'west ham',
  'luton town':              'luton',
};

export function resolveTeamName(fdName: string): string {
  const normalized = normalizeTeamName(fdName);
  return TEAM_NAME_OVERRIDES[normalized] ?? normalized;
}

export interface OddsEvent {
  id: string;
  home_team: string;
  away_team: string;
  commence_time: string; // ISO 8601 UTC
}

export function matchOddsEvent<T extends OddsEvent>(
  fdHome: string,
  fdAway: string,
  fdDate: string | Date,
  oddsEvents: T[],
): T | null {
  const resolvedHome = resolveTeamName(fdHome);
  const resolvedAway = resolveTeamName(fdAway);
  const fdTime = new Date(fdDate).getTime();

  for (const event of oddsEvents) {
    const oddsHome = resolveTeamName(event.home_team);
    const oddsAway = resolveTeamName(event.away_team);
    const timeDiff = Math.abs(new Date(event.commence_time).getTime() - fdTime);

    if (oddsHome === resolvedHome && oddsAway === resolvedAway && timeDiff <= 3_600_000) {
      return event;
    }
  }
  return null;
}
