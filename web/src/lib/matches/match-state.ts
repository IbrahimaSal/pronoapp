// État d'une carte de match, repris de FixtureMatchCard (mobile).

const DAY_MS = 86_400_000;

export type MatchStatusLabel =
  | 'disponible'
  | 'pronostique'
  | 'live'
  | 'miTemps'
  | 'prolongation'
  | 'tirsAuBut'
  | 'enDirect'
  | 'termine';

// aFaire : pronostic attendu ; fait : pronostic posé ; live : en cours ; neutre : terminé ou autre.
export type MatchTone = 'aFaire' | 'fait' | 'live' | 'neutre';

export interface MatchCardState {
  statut: MatchStatusLabel;
  tone: MatchTone;
  canPredict: boolean;
  showCountdown: boolean;
  // Date provisoire du fournisseur : l'heure n'est pas affichée (US-113).
  kickoffPending: boolean;
}

interface MatchLike {
  startsAt: string;
  status: string;
  period?: string | null;
  kickoffConfirmed?: boolean;
}

const LIVE_PERIODS: Record<string, MatchStatusLabel> = {
  PAUSED: 'miTemps',
  EXTRA_TIME: 'prolongation',
  PENALTY_SHOOTOUT: 'tirsAuBut',
};

export function matchCardState(match: MatchLike, hasProno: boolean, now: Date): MatchCardState {
  const untilKickoff = Date.parse(match.startsAt) - now.getTime();
  const scheduled = match.status === 'SCHEDULED';
  // Coup d'envoi passé alors que le data-service n'a pas encore basculé le match en direct.
  const imminent = scheduled && untilKickoff <= 0;
  const canPredict = scheduled && untilKickoff > 0;
  const kickoffPending = canPredict && match.kickoffConfirmed === false;

  if (match.status === 'LIVE') {
    const statut = (match.period && LIVE_PERIODS[match.period]) || 'live';
    return { statut, tone: 'live', canPredict, showCountdown: false, kickoffPending };
  }
  if (imminent) return { statut: 'enDirect', tone: 'live', canPredict, showCountdown: false, kickoffPending };
  if (match.status === 'FINISHED') {
    return { statut: 'termine', tone: 'neutre', canPredict, showCountdown: false, kickoffPending };
  }
  return {
    statut: hasProno ? 'pronostique' : 'disponible',
    tone: canPredict ? (hasProno ? 'fait' : 'aFaire') : 'neutre',
    canPredict,
    showCountdown: canPredict && !kickoffPending && untilKickoff < DAY_MS,
    kickoffPending,
  };
}

export type LiveIndicator = 'exact' | 'bonneVoie' | 'compromis' | 'attente';

type Outcome = 'home' | 'away' | 'draw';
const outcome = (home: number, away: number): Outcome => (home > away ? 'home' : away > home ? 'away' : 'draw');

export function liveIndicator(
  prediction: { homeScore?: number; awayScore?: number },
  homeScore: number | null | undefined,
  awayScore: number | null | undefined,
): LiveIndicator {
  const { homeScore: predHome, awayScore: predAway } = prediction;
  if (predHome == null || predAway == null || homeScore == null || awayScore == null) return 'attente';
  if (predHome === homeScore && predAway === awayScore) return 'exact';
  return outcome(predHome, predAway) === outcome(homeScore, awayScore) ? 'bonneVoie' : 'compromis';
}

export function oddsPercentages(
  oddsHome?: number | null,
  oddsDraw?: number | null,
  oddsAway?: number | null,
): { home: number; draw: number; away: number } | null {
  if (!oddsHome || !oddsAway) return null;
  const invHome = 1 / oddsHome;
  const invDraw = oddsDraw ? 1 / oddsDraw : 0;
  const invAway = 1 / oddsAway;
  const total = invHome + invDraw + invAway;
  const home = Math.round((invHome / total) * 100);
  const draw = Math.round((invDraw / total) * 100);
  return { home, draw, away: 100 - home - draw };
}
