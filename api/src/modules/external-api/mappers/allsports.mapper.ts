import { EventStatus } from '@prisma/client';

// ── Basketball fixture (AllSports /basketball/) ───────────────────────────────
export interface AllSportsBasketballGame {
  event_key:          number;
  event_date:         string;       // "2026-02-21"
  event_time:         string;       // "18:00"
  event_home_team:    string;
  home_team_key:      number;
  event_away_team:    string;
  away_team_key:      number;
  event_final_result: string | null; // "113 - 118"
  event_status:       string;        // "Finished" | "Not Started" | "1st Quarter" …
  event_live:         '0' | '1';
  league_key:         number;
  league_name:        string;
  league_season:      string;        // "2025/2026"
  home_team_logo:     string | null;
  away_team_logo:     string | null;
}

// ── Tennis fixture (AllSports /tennis/) ───────────────────────────────────────
export interface AllSportsTennisMatch {
  event_key:           number;
  event_date:          string;
  event_time:          string;
  event_first_player:  string;
  first_player_key:    number;
  event_second_player: string;
  second_player_key:   number;
  event_final_result:  string | null; // sets won "2 - 1"
  event_status:        string;
  event_live:          '0' | '1';
  event_winner:        string | null; // "First Player" | "Second Player"
  league_key:          number;
  league_name:         string;
  league_season:       string;
  country_name:        string;        // "Atp Singles" | "Wta Singles" | …
}

// ── Status mappers ────────────────────────────────────────────────────────────
const ALLSPORTS_FINISHED = new Set([
  'Finished', 'After Extra Time', 'After Over Time', 'After Penalties', 'Cancelled',
]);
const ALLSPORTS_LIVE = new Set([
  '1st Quarter', '2nd Quarter', '3rd Quarter', '4th Quarter',
  'Halftime', 'Overtime', 'Set 1', 'Set 2', 'Set 3', 'Set 4', 'Set 5',
  '1st Half', '2nd Half', 'Extra Time',
]);

export function mapAllSportsStatus(status: string): EventStatus {
  if (ALLSPORTS_FINISHED.has(status)) return 'FINISHED';
  if (ALLSPORTS_LIVE.has(status))     return 'LIVE';
  return 'SCHEDULED';
}

// ── Score parsers ─────────────────────────────────────────────────────────────

/** "113 - 118" → { homeScore: 113, awayScore: 118 } */
export function parseBasketballScore(raw: string | null): { homeScore: number; awayScore: number } | null {
  if (!raw) return null;
  const [h, a] = raw.split('-').map((s) => parseInt(s.trim(), 10));
  if (isNaN(h) || isNaN(a)) return null;
  return { homeScore: h, awayScore: a };
}

/** "2 - 1" (sets) → { homeScore: 2, awayScore: 1 } */
export function parseTennisSetsScore(raw: string | null): { homeScore: number; awayScore: number } | null {
  if (!raw) return null;
  const [h, a] = raw.split('-').map((s) => parseInt(s.trim(), 10));
  if (isNaN(h) || isNaN(a)) return null;
  return { homeScore: h, awayScore: a };
}
