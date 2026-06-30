export interface FdSeason {
  id: number;
  startDate: string;
  endDate: string;
  currentMatchday: number | null;
  winner: unknown | null;
}

export interface FdCompetition {
  id: number;
  name: string;
  code: string;
  type: string;
  emblem: string;
  area: { id: number; name: string; code: string; flag: string | null };
  currentSeason: FdSeason;
  seasons: FdSeason[];
  lastUpdated: string;
}

export interface FdTeam {
  id: number;
  name: string | null;  // null for TBD knock-out teams
  shortName: string | null;
  tla: string | null;
  crest: string | null;
}

export interface FdScore {
  winner: string | null;
  duration: string;
  fullTime:  { home: number | null; away: number | null };
  halfTime:  { home: number | null; away: number | null };
  extraTime?: { home: number | null; away: number | null } | null;
}

export interface FdMatch {
  id: number;
  utcDate: string;
  status: string;
  matchday: number | null;
  stage: string;
  group: string | null;
  lastUpdated: string;
  homeTeam: FdTeam;
  awayTeam: FdTeam;
  score: FdScore;
  competition: { id: number; name: string; code: string; emblem: string };
  season: FdSeason;
  minute: number | null;
  injuryTime: number | null;
}

export interface FdMatchesResponse {
  filters: Record<string, unknown>;
  resultSet: { count: number; competitions: string; first: string; last: string; played: number };
  competition: Pick<FdCompetition, 'id' | 'name' | 'code' | 'emblem'>;
  matches: FdMatch[];
}

// ─── Standings ──────────────────────────────────────────────────────────────

export interface FdStandingRow {
  position: number;
  team: FdTeam;
  playedGames: number;
  won: number;
  draw: number;
  lost: number;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  form: string | null;
}

export interface FdStandingsTable {
  stage: string;
  type: string;
  group: string | null;
  table: FdStandingRow[];
}

export interface FdStandingsResponse {
  filters: Record<string, unknown>;
  area: { id: number; name: string };
  competition: Pick<FdCompetition, 'id' | 'name' | 'code'>;
  season: FdSeason;
  standings: FdStandingsTable[];
}

// ─── Scorers ────────────────────────────────────────────────────────────────

export interface FdScorer {
  player: { id: number; name: string; nationality: string | null };
  team: FdTeam;
  goals: number;
  assists: number | null;
  penalties: number | null;
}

export interface FdScorersResponse {
  filters: Record<string, unknown>;
  competition: Pick<FdCompetition, 'id' | 'name' | 'code'>;
  season: FdSeason;
  scorers: FdScorer[];
}
