import { PARIS_TZ } from '../time-zone';

// Le serveur tourne en UTC et les joueurs sont en France : un match de 23:30 UTC appartient au lendemain.
const PARIS_DAY = new Intl.DateTimeFormat('en-CA', {
  timeZone: PARIS_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

export interface DatedMatch {
  startsAt: string;
  status: string;
}

export interface MatchDay<T extends DatedMatch> {
  key: string;
  matches: T[];
  hasLive: boolean;
}

export function parisDayKey(date: string | Date): string {
  return PARIS_DAY.format(new Date(date));
}

export function isDayKey(value: unknown): value is string {
  return typeof value === 'string' && DAY_KEY.test(value);
}

export function groupMatchesByDay<T extends DatedMatch>(matches: T[]): MatchDay<T>[] {
  const byDay = new Map<string, T[]>();
  for (const match of matches) {
    const key = parisDayKey(match.startsAt);
    const day = byDay.get(key);
    if (day) day.push(match);
    else byDay.set(key, [match]);
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, dayMatches]) => ({
      key,
      // Dates ISO de l'API, toutes en UTC : l'ordre des chaînes est l'ordre chronologique.
      matches: dayMatches.sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
      hasLive: dayMatches.some((m) => m.status === 'LIVE'),
    }));
}

// Comme le mobile : le jour d'un match en direct, sinon le plus proche d'aujourd'hui (le plus ancien à égalité).
export function pickDefaultDay(days: MatchDay<DatedMatch>[], now: Date): string | null {
  const live = days.find((d) => d.hasLive);
  if (live) return live.key;
  const today = Date.parse(parisDayKey(now));
  let best: string | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const { key } of days) {
    const distance = Math.abs(Date.parse(key) - today) / DAY_MS;
    if (distance < bestDistance) {
      best = key;
      bestDistance = distance;
    }
  }
  return best;
}

// Journée de ligue, comme LeagueMatchdayScreen : le jour d'un match en direct (ou programmé dont le coup d'envoi est
// passé), sinon le premier jour avec un match à venir, sinon le premier jour.
export function pickNextDay(days: MatchDay<DatedMatch>[], now: Date): string | null {
  const time = now.getTime();
  const started = (m: DatedMatch) => m.status === 'SCHEDULED' && Date.parse(m.startsAt) <= time;
  const live = days.find((d) => d.hasLive || d.matches.some(started));
  if (live) return live.key;
  const next = days.find((d) => d.matches.some((m) => Date.parse(m.startsAt) > time));
  return next?.key ?? days[0]?.key ?? null;
}
