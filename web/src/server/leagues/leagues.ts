import 'server-only';
import { cache } from 'react';
import type { EventDetail } from '@matchflair/shared-types/event.types';
import { translateCompetition, translateCountry } from '@matchflair/i18n';
import type { AvailableCompetition, League, LeagueMember, LeagueRuleView } from '@matchflair/shared-types/league.types';
import { ApiRequestError } from '../session/errors';
import { callApi } from '../session/session';

// Lectures de l'accueil et de la journée de ligue (US-106), par le client authentifié comme celles d'US-101.

// Comme HomeScreen : assez de matchs à venir pour couvrir la journée suivante de chaque ligue.
const UPCOMING_LIMIT = 200;
// Comme LeagueMatchdayScreen : un match encore programmé plus d'un jour après son coup d'envoi est écarté.
const STALE_SCHEDULED_MS = 24 * 3_600_000;

export async function getMyLeagues(returnPath: string): Promise<League[]> {
  return callApi<League[]>(returnPath, '/leagues/me');
}

export async function getMyUpcomingMatches(returnPath: string): Promise<EventDetail[]> {
  return callApi<EventDetail[]>(returnPath, `/events/my-upcoming?limit=${UPCOMING_LIMIT}`);
}

// Ligue inconnue (404) ou d'un autre joueur (403) : la page la traite comme introuvable. Mis en cache pour la
// requête : la page et ses métadonnées lisent la même ligue.
export const getLeague = cache(async (returnPath: string, leagueId: string): Promise<League | null> => {
  try {
    return await callApi<League>(returnPath, `/leagues/${leagueId}`);
  } catch (error) {
    if (error instanceof ApiRequestError && (error.status === 404 || error.status === 403)) return null;
    throw error;
  }
});

// Classement trié par points (API) ; null pour une ligue inconnue ou d'un autre joueur, comme getLeague.
export async function getLeaderboard(returnPath: string, leagueId: string): Promise<LeagueMember[] | null> {
  try {
    return await callApi<LeagueMember[]>(returnPath, `/leagues/${leagueId}/leaderboard`);
  } catch (error) {
    if (error instanceof ApiRequestError && (error.status === 404 || error.status === 403)) return null;
    throw error;
  }
}

// Règles de la ligue (membres seulement) ; null pour une ligue inconnue ou d'un autre joueur.
export async function getLeagueRules(returnPath: string, leagueId: string): Promise<LeagueRuleView[] | null> {
  try {
    return await callApi<LeagueRuleView[]>(returnPath, `/leagues/${leagueId}/rules`);
  } catch (error) {
    if (error instanceof ApiRequestError && (error.status === 404 || error.status === 403)) return null;
    throw error;
  }
}

// Choix proposé par le sélecteur de compétitions : seulement ce qu'affiche le composant client.
export interface CompetitionChoice {
  id: string;
  name: string;
  country: string | null;
}

export async function getCompetitionChoices(returnPath: string): Promise<CompetitionChoice[]> {
  const competitions = await callApi<AvailableCompetition[]>(returnPath, '/leagues/competitions');
  return competitions.map((c) => ({
    id: c.id,
    name: translateCompetition(c.name),
    country: c.country ? translateCountry(c.country) : null,
  }));
}

// Matchs des compétitions de la ligue : à venir, en direct et terminés, sans doublon, par heure de coup d'envoi.
export async function getLeagueMatches(returnPath: string, league: League, now: Date): Promise<EventDetail[]> {
  const competitionIds = (league.competitions ?? []).map((c) => c.competitionId);
  const batches = await Promise.all(
    competitionIds.flatMap((id) =>
      ['SCHEDULED', 'LIVE', 'FINISHED'].map((status) =>
        callApi<EventDetail[]>(returnPath, `/events?competitionId=${encodeURIComponent(id)}&status=${status}`),
      ),
    ),
  );
  const oldest = now.getTime() - STALE_SCHEDULED_MS;
  const byId = new Map<string, EventDetail>();
  for (const match of batches.flat()) {
    if (match.status === 'SCHEDULED' && Date.parse(match.startsAt) < oldest) continue;
    byId.set(match.id, match);
  }
  return [...byId.values()].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}
