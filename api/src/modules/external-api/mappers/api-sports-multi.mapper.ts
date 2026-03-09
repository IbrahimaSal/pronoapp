import { EventStatus } from '@prisma/client';

// ── League IDs ────────────────────────────────────────────────────────────────
// API-Sports basketball (v1.basketball.api-sports.io)
export const BASKETBALL_LEAGUE_MAPPING: Record<number, string> = {
  12: 'nba',
};

// API-Sports rugby (v1.rugby.api-sports.io) — IDs vérifiés via /leagues
export const RUGBY_LEAGUE_MAPPING: Record<number, string> = {
  16: 'top-14',               // Top 14 France
  13: 'premiership',          // Premiership Rugby England
  76: 'urc',                  // United Rugby Championship
  54: 'champions-cup',        // European Rugby Champions Cup
  52: 'challenge-cup',        // Challenge Cup Europe
};

// TheSportsDB (free, no key) tennis league IDs
export const TENNIS_LEAGUE_MAPPING: Record<number, string> = {
  429: 'atp-tour',
};

export const BASKETBALL_SLUG_TO_ID: Record<string, number> = Object.fromEntries(
  Object.entries(BASKETBALL_LEAGUE_MAPPING).map(([id, slug]) => [slug, Number(id)]),
);
export const RUGBY_SLUG_TO_ID: Record<string, number> = Object.fromEntries(
  Object.entries(RUGBY_LEAGUE_MAPPING).map(([id, slug]) => [slug, Number(id)]),
);
export const TENNIS_SLUG_TO_ID: Record<string, number> = Object.fromEntries(
  Object.entries(TENNIS_LEAGUE_MAPPING).map(([id, slug]) => [slug, Number(id)]),
);

// ── Status mappers ────────────────────────────────────────────────────────────
const LIVE_SHORT   = new Set(['Q1','Q2','Q3','Q4','OT','HT','BT','1H','2H','ET','P','LIVE','IN_PLAY','BP']);
const FINISH_SHORT = new Set(['FT','AOT','AET','PEN','FT_PEN','CANC','ABD','POST','SUSP','WO','AWD']);

export function mapMultiSportStatus(short: string): EventStatus {
  if (LIVE_SHORT.has(short))   return 'LIVE';
  if (FINISH_SHORT.has(short)) return 'FINISHED';
  return 'SCHEDULED';
}

// ── Normalised game shape from API-Sports basketball / rugby ──────────────────
export interface ApiSportsGame {
  id:              number;
  date:            string;       // ISO
  statusShort:     string;
  leagueId:        number;
  leagueSeason:    string;
  round:           string | undefined; // "Regular Season - 15", undefined for basketball
  homeTeamId:      number;
  homeTeamName:    string;
  homeTeamLogo:    string;
  awayTeamId:      number;
  awayTeamName:    string;
  awayTeamLogo:    string;
  homeScore:       number | null;
  awayScore:       number | null;
}

export function normalizeBasketballGame(r: Record<string, unknown>): ApiSportsGame {
  const teams  = r['teams']  as Record<string, Record<string, unknown>>;
  const scores = r['scores'] as Record<string, Record<string, number | null>> | undefined;
  const league = r['league'] as Record<string, unknown>;
  const status = r['status'] as Record<string, unknown>;
  const date   = r['date']   as string;

  return {
    id:           r['id'] as number,
    date,
    statusShort:  status['short'] as string,
    leagueId:     league['id']   as number,
    leagueSeason: String(league['season'] ?? ''),
    round:        undefined, // NBA has no traditional rounds
    homeTeamId:   teams['home']['id']   as number,
    homeTeamName: teams['home']['name'] as string,
    homeTeamLogo: (teams['home']['logo'] ?? '') as string,
    awayTeamId:   teams['away']['id']   as number,
    awayTeamName: teams['away']['name'] as string,
    awayTeamLogo: (teams['away']['logo'] ?? '') as string,
    homeScore:    scores?.['home']?.['total'] ?? null,
    awayScore:    scores?.['away']?.['total'] ?? null,
  };
}

export function normalizeRugbyGame(r: Record<string, unknown>): ApiSportsGame {
  const teams  = r['teams']  as Record<string, Record<string, unknown>>;
  const scores = r['scores'] as Record<string, Record<string, number | null>> | undefined;
  const league = r['league'] as Record<string, unknown>;
  const status = r['status'] as Record<string, unknown>;
  const date   = r['date']   as string;

  return {
    id:           r['id'] as number,
    date,
    statusShort:  status['short'] as string,
    leagueId:     league['id']   as number,
    leagueSeason: String(league['season'] ?? ''),
    round:        (league['round'] as string | null) ?? undefined,
    homeTeamId:   teams['home']['id']   as number,
    homeTeamName: teams['home']['name'] as string,
    homeTeamLogo: (teams['home']['logo'] ?? '') as string,
    awayTeamId:   teams['away']['id']   as number,
    awayTeamName: teams['away']['name'] as string,
    awayTeamLogo: (teams['away']['logo'] ?? '') as string,
    homeScore:    scores?.['home']?.['current'] ?? null,
    awayScore:    scores?.['away']?.['current'] ?? null,
  };
}

// ── Normalised team shape ─────────────────────────────────────────────────────
export interface ApiSportsTeam {
  id:   number;
  name: string;
  code: string | null;
  logo: string;
}

export function normalizeTeam(r: Record<string, unknown>): ApiSportsTeam {
  // Basketball/rugby team objects differ slightly — handle both
  const team = (r['team'] ?? r) as Record<string, unknown>;
  return {
    id:   team['id']   as number,
    name: team['name'] as string,
    code: (team['code'] ?? team['abbreviation'] ?? null) as string | null,
    logo: (team['logo'] ?? '') as string,
  };
}

// ── TheSportsDB tennis ────────────────────────────────────────────────────────
export interface TheSportsDbEvent {
  idEvent:      string;
  strHomeTeam:  string;
  strAwayTeam:  string;
  intHomeScore: string | null;
  intAwayScore: string | null;
  strStatus:    string;
  strTimestamp: string | null;
  dateEvent:    string;
  strTime:      string | null;
  idLeague:     string;
}

const TSDB_FINISHED = new Set(['FT', 'AOT', 'Finished', 'Match Finished', 'FT_PEN']);

export function mapTsdbStatus(status: string): EventStatus {
  if (TSDB_FINISHED.has(status)) return 'FINISHED';
  if (status === 'Not Started' || !status) return 'SCHEDULED';
  return 'LIVE';
}

export function mapTsdbResult(ev: TheSportsDbEvent) {
  if (mapTsdbStatus(ev.strStatus) === 'FINISHED' && ev.intHomeScore != null && ev.intAwayScore != null) {
    return { homeScore: Number(ev.intHomeScore), awayScore: Number(ev.intAwayScore) };
  }
  return null;
}
