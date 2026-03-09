import { EventStatus } from '@prisma/client';

// API-Football League ID → Competition slug mapping
export const LEAGUE_MAPPING: Record<number, string> = {
  // Division 1 (Big 5)
  61:  'ligue-1',
  39:  'premier-league',
  140: 'la-liga',
  135: 'serie-a',
  78:  'bundesliga',
  // Coupes continentales
  2:   'champions-league',
  3:   'europa-league',
  848: 'conference-league',
  // Coupes nationales
  66:  'coupe-de-france',
  45:  'fa-cup',
  143: 'copa-del-rey',
  137: 'coppa-italia',
  81:  'dfb-pokal',
};

// Reverse: competition slug → API-Football league ID
export const SLUG_TO_LEAGUE_ID: Record<string, number> = Object.fromEntries(
  Object.entries(LEAGUE_MAPPING).map(([id, slug]) => [slug, Number(id)]),
);

// API-Football status → our EventStatus
export function mapFixtureStatus(apiStatus: string): EventStatus {
  switch (apiStatus) {
    case 'NS':
    case 'TBD':
      return 'SCHEDULED';
    case '1H':
    case '2H':
    case 'HT':
    case 'ET':
    case 'P':
    case 'BT':
    case 'LIVE':
      return 'LIVE';
    case 'FT':
    case 'AET':
    case 'PEN':
      return 'FINISHED';
    case 'PST':
      return 'POSTPONED';
    case 'CANC':
    case 'ABD':
    case 'AWD':
    case 'WO':
      return 'CANCELLED';
    default:
      return 'SCHEDULED';
  }
}

export interface ApiFootballTeam {
  team: {
    id: number;
    name: string;
    code: string | null;
    logo: string;
  };
}

export interface ApiFootballFixture {
  fixture: {
    id: number;
    date: string;
    status: { short: string };
  };
  league: {
    id: number;
    round: string;
  };
  teams: {
    home: { id: number; name: string; logo: string };
    away: { id: number; name: string; logo: string };
  };
  goals: {
    home: number | null;
    away: number | null;
  };
  score: {
    halftime: { home: number | null; away: number | null };
  };
}

export function mapTeamToCompetitor(
  team: ApiFootballTeam['team'],
  sportId: string,
) {
  return {
    externalId: String(team.id),
    sportId,
    name: team.name,
    shortName: team.code || null,
    logoUrl: team.logo || null,
    type: 'TEAM' as const,
  };
}

export function mapFixtureResult(fixture: ApiFootballFixture) {
  const status = mapFixtureStatus(fixture.fixture.status.short);

  if (status === 'FINISHED' && fixture.goals.home !== null && fixture.goals.away !== null) {
    return {
      homeScore: fixture.goals.home,
      awayScore: fixture.goals.away,
      htHome: fixture.score.halftime.home,
      htAway: fixture.score.halftime.away,
    };
  }
  return null;
}
