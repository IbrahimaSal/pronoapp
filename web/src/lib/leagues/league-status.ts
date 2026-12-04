import { translateRound } from '@matchflair/i18n';
import { parisDayKey } from '../matches/match-days';

// Statut d'une ligue sur l'accueil, repris de getLeagueStatus (HomeScreen mobile). `now` est passé en paramètre pour
// que le rendu serveur et les tests en dépendent explicitement.

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

export interface StatusMatch {
  id: string;
  competitionId: string;
  startsAt: string;
  status: string;
  matchday: number | null;
  round: string | null;
  homeScore: number | null;
  awayScore: number | null;
}

export type LeagueStatusType = 'live' | 'urgent' | 'aFaire' | 'aJour';

export type LeagueStatusDetail =
  | { kind: 'aucunMatch' }
  | { kind: 'saisonTerminee' }
  | { kind: 'faits'; journee: string }
  | { kind: 'manquants'; journee: string; manquants: number }
  | { kind: 'direct'; scores: string[]; matchs: number };

export interface LeagueStatus {
  type: LeagueStatusType;
  detail: LeagueStatusDetail;
}

// Semaine calculée sur le jour de Paris (le mobile prend le fuseau du téléphone), même formule que le mobile.
function weekKey(startsAt: string): string {
  const day = new Date(`${parisDayKey(startsAt)}T00:00:00Z`);
  const jan1 = new Date(Date.UTC(day.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((day.getTime() - jan1.getTime()) / DAY_MS + jan1.getUTCDay() + 1) / 7);
  return `w:${day.getUTCFullYear()}-${week}`;
}

function matchdayKey(m: StatusMatch): string {
  if (m.matchday != null) return `md:${m.matchday}`;
  if (m.round) return `r:${m.round}`;
  return weekKey(m.startsAt);
}

function journeeLabel(m: StatusMatch): string {
  if (m.matchday != null) return `J${m.matchday}`;
  if (m.round) return translateRound(m.round);
  return '';
}

const byKickoff = (a: StatusMatch, b: StatusMatch) => a.startsAt.localeCompare(b.startsAt);

export function leagueStatus(
  league: { competitionIds: string[] },
  matches: StatusMatch[],
  predictedIds: Set<string>,
  now: Date,
): LeagueStatus {
  const time = now.getTime();
  const competitions = new Set(league.competitionIds);
  const mine = matches.filter(
    (m) => competitions.has(m.competitionId) && (m.status !== 'SCHEDULED' || Date.parse(m.startsAt) > time - 3 * HOUR_MS),
  );
  if (mine.length === 0) return { type: 'aJour', detail: { kind: 'aucunMatch' } };

  const live = mine.filter((m) => m.status === 'LIVE');
  const reference = live.length > 0 ? [...live].sort(byKickoff)[0] : mine.filter((m) => m.status === 'SCHEDULED').sort(byKickoff)[0];
  if (!reference) return { type: 'aJour', detail: { kind: 'saisonTerminee' } };

  const activeKey = matchdayKey(reference);
  const matchday = mine.filter((m) => matchdayKey(m) === activeKey).sort(byKickoff);
  const journee = matchday.length > 0 ? journeeLabel(matchday[0]) : '';
  const started = matchday.some((m) => m.status === 'LIVE' || m.status === 'FINISHED' || Date.parse(m.startsAt) <= time);
  const missing = matchday.filter((m) => m.status === 'SCHEDULED' && !predictedIds.has(m.id));

  if (missing.length === 0) {
    if (live.length > 0) {
      const scores = live.filter((m) => m.homeScore != null && m.awayScore != null).map((m) => `${m.homeScore}-${m.awayScore}`);
      return { type: 'live', detail: { kind: 'direct', scores, matchs: live.length } };
    }
    return { type: 'aJour', detail: { kind: 'faits', journee } };
  }

  const detail: LeagueStatusDetail = { kind: 'manquants', journee, manquants: missing.length };
  const untilNext = Date.parse(missing[0].startsAt) - time;
  return { type: started || untilNext < DAY_MS ? 'urgent' : 'aFaire', detail };
}
