// ── Sport-specific result types ──

export interface FootballResult {
  homeScore: number;
  awayScore: number;
  htHome?: number;
  htAway?: number;
}

export interface BasketballResult {
  homeScore: number;
  awayScore: number;
  quarters?: number[];
  overtime?: boolean;
}

export interface TennisResult {
  winner: 'home' | 'away';
  sets: Array<{ home: number; away: number }>;
  totalSetsWon: { home: number; away: number };
}

export interface RugbyResult {
  homeScore: number;
  awayScore: number;
  homeTries: number;
  awayTries: number;
}

export interface CombatResult {
  winner: 'home' | 'away';
  method: 'KO_TKO' | 'SUBMISSION' | 'DECISION' | 'DQ' | 'NO_CONTEST';
  round?: number;
  time?: string;
}

export type EventResult =
  | FootballResult
  | BasketballResult
  | TennisResult
  | RugbyResult
  | CombatResult;

// ── Helpers to determine winner from result ──

export function getWinnerFromResult(sportSlug: string, result: Record<string, any>): 'home' | 'away' | 'draw' {
  switch (sportSlug) {
    case 'football':
    case 'basketball':
    case 'rugby': {
      const home = result.homeScore as number;
      const away = result.awayScore as number;
      if (home > away) return 'home';
      if (away > home) return 'away';
      return 'draw';
    }
    case 'tennis':
    case 'ufc':
    case 'boxing':
    case 'wrestling':
      return result.winner as 'home' | 'away';
    default:
      return 'draw';
  }
}
