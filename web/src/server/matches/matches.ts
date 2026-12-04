import 'server-only';
import { cache } from 'react';
import type { CompetitionSummary } from '@matchflair/shared-types/competition.types';
import type { EventDetail } from '@matchflair/shared-types/event.types';
import type {
  EventPredictionStatus,
  LeagueWithPredictions,
  MyPrediction,
} from '@matchflair/shared-types/prediction.types';
import { ApiRequestError } from '../session/errors';
import { callApi } from '../session/session';

// Lectures des écrans compétitions et matchs (US-101), toujours par le client authentifié : chaque appel prend
// l'adresse de la page, où revenir si la session a expiré.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Limite de GET /predictions/me/events.
const STATUS_BATCH = 50;

// L'API ne valide pas le format des identifiants : un identifiant mal formé y lève une erreur 500.
export function isUuid(value: string): boolean {
  return UUID.test(value);
}

async function orNullOn404<T>(request: Promise<T>): Promise<T | null> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) return null;
    throw error;
  }
}

// Mis en cache pour la requête : la page d'une compétition et ses métadonnées lisent la même liste.
export const getFootballCompetitions = cache(async (returnPath: string): Promise<CompetitionSummary[]> => {
  const competitions = await callApi<CompetitionSummary[]>(returnPath, '/events/competitions?sport=football');
  return competitions.filter((c) => c.finishedCount + c.scheduledCount > 0);
});

export async function getCompetitionMatches(returnPath: string, competitionId: string): Promise<EventDetail[]> {
  return callApi<EventDetail[]>(returnPath, `/events?competitionId=${encodeURIComponent(competitionId)}`);
}

// Pronostics du joueur pour ces matchs, indexés par identifiant de match.
export async function getMyPredictionStatuses(
  returnPath: string,
  eventIds: string[],
): Promise<Record<string, EventPredictionStatus>> {
  const batches: string[][] = [];
  for (let i = 0; i < eventIds.length; i += STATUS_BATCH) batches.push(eventIds.slice(i, i + STATUS_BATCH));
  const results = await Promise.all(
    batches.map((ids) =>
      callApi<Record<string, EventPredictionStatus>>(returnPath, `/predictions/me/events?eventIds=${ids.join(',')}`),
    ),
  );
  return Object.assign({}, ...results);
}

// Mis en cache pour la requête : la page et ses métadonnées lisent le même match.
export const getMatch = cache(async (returnPath: string, eventId: string): Promise<EventDetail | null> =>
  orNullOn404(callApi<EventDetail>(returnPath, `/events/${eventId}`)),
);

export const myPredictionPath = (eventId: string) => `/predictions/me?fixtureId=${eventId}`;

// Pronostic global (sans ligue), le seul que les clients posent.
export function globalPrediction(predictions: MyPrediction[]): MyPrediction | null {
  return predictions.find((p) => p.leagueId === null) ?? null;
}

export async function getMyPrediction(returnPath: string, eventId: string): Promise<MyPrediction | null> {
  return globalPrediction(await callApi<MyPrediction[]>(returnPath, myPredictionPath(eventId)));
}

export async function getLeaguesForMatch(returnPath: string, eventId: string): Promise<LeagueWithPredictions[]> {
  const result = await orNullOn404(
    callApi<{ leagues: LeagueWithPredictions[] }>(returnPath, `/predictions/fixture/${eventId}/leagues`),
  );
  return result?.leagues ?? [];
}

interface ScoringRuleGroup {
  category: string;
  rules: { defaultPoints: number; isEnabled: boolean }[];
}

// Somme des règles de base actives, comme « pts potentiels max » sur le mobile.
export async function getMaxBasePoints(returnPath: string): Promise<number> {
  const groups = await callApi<ScoringRuleGroup[]>(returnPath, '/scoring/rules?sport=football');
  return groups
    .filter((g) => g.category === 'BASE')
    .flatMap((g) => g.rules)
    .filter((r) => r.isEnabled)
    .reduce((sum, r) => sum + r.defaultPoints, 0);
}
