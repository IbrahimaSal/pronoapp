/**
 * AllSports API returns `event_time` in the competition's local timezone, not UTC.
 * Proved by Ligue 1 (France): AllSports returns "20:45" for a match at 20:45 CEST (= 18:45 UTC).
 *
 * Mapping: country_name (football/basketball) or league_key (tennis) → IANA timezone.
 */

const COUNTRY_TIMEZONE: Record<string, string> = {
  France:    'Europe/Paris',
  Spain:     'Europe/Madrid',
  Germany:   'Europe/Berlin',
  Italy:     'Europe/Rome',
  England:   'Europe/London',
  Monaco:    'Europe/Monaco',
  Australia: 'Australia/Melbourne',
  China:     'Asia/Shanghai',
  USA:       'America/New_York',
  Canada:    'America/Toronto',
};

// Tennis: country_name = "Atp Singles" / "Wta Singles" — not a real country.
// Map league_key → timezone for all tracked tennis tournaments.
const TENNIS_LEAGUE_TIMEZONE: Record<string, string> = {
  '2155': 'Europe/Paris',      // Roland Garros
  '1236': 'Australia/Melbourne', // Australian Open
  '2053': 'Europe/London',    // Wimbledon
  '1217': 'America/New_York', // US Open
  '1903': 'America/Los_Angeles', // Indian Wells Masters
  '1928': 'America/New_York', // Miami Open
  '1970': 'Europe/Monaco',    // Monte-Carlo Masters
  '2004': 'Europe/Madrid',    // Madrid Open
  '2011': 'Europe/Rome',      // Italian Open (Rome)
  '2078': 'America/Toronto',  // Canadian Open – Montreal
  '1531': 'America/Toronto',  // Canadian Open – Toronto
  '1210': 'America/New_York', // Western & Southern (Cincinnati)
  '1667': 'Asia/Shanghai',    // Shanghai Masters
  '1725': 'Europe/Paris',     // Rolex Paris Masters
};

/**
 * Convert an AllSports local date+time pair to UTC.
 * Uses the Intl API — no external dependency, handles DST automatically.
 *
 * How it works:
 *   1. Interpret date+time as UTC (naive).
 *   2. Format that UTC instant in the target timezone → reveals the local-time offset.
 *   3. Subtract the offset → true UTC.
 */
export function localToUTC(date: string, time: string, timezone: string): Date {
  const naive = new Date(`${date}T${time}:00Z`);

  const localStr = new Intl.DateTimeFormat('sv-SE', {
    timeZone: timezone,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false,
  }).format(naive);

  const localAsUTC = new Date(localStr.replace(' ', 'T') + 'Z');
  const offsetMs = localAsUTC.getTime() - naive.getTime();
  return new Date(naive.getTime() - offsetMs);
}

export function footballScheduledAt(raw: { event_date: string; event_time?: string; country_name?: string; league_country?: string }): Date {
  const date = raw.event_date;
  const time = raw.event_time ?? '00:00';
  const country = raw.country_name ?? raw.league_country ?? '';
  const timezone = COUNTRY_TIMEZONE[country] ?? 'UTC';
  const result = localToUTC(date, time, timezone);
  return isNaN(result.getTime()) ? new Date() : result;
}

export function tennisScheduledAt(raw: { event_date: string; event_time?: string; league_key?: string | number }): Date {
  const date = raw.event_date;
  const time = raw.event_time ?? '00:00';
  const key = String(raw.league_key ?? '');
  const timezone = TENNIS_LEAGUE_TIMEZONE[key] ?? 'UTC';
  const result = localToUTC(date, time, timezone);
  return isNaN(result.getTime()) ? new Date() : result;
}

export function basketballScheduledAt(raw: { event_date: string; event_time?: string; country_name?: string }): Date {
  // NBA: AllSports returns Eastern Time. league_country not reliable for basketball.
  const date = raw.event_date;
  const time = raw.event_time ?? '00:00';
  const country = raw.country_name ?? '';
  const timezone = COUNTRY_TIMEZONE[country] ?? 'America/New_York';
  const result = localToUTC(date, time, timezone);
  return isNaN(result.getTime()) ? new Date() : result;
}
