import type { PredictionListItem } from '@matchflair/shared-types/prediction.types';

type Points = Pick<PredictionListItem, 'pointsBase' | 'pointsBonusMatch' | 'pointsMultiplier' | 'pointsPenalty' | 'pointsEarned'>;

// Ligne de calcul du mobile : termes nuls omis.
export function formulaParts(p: Points): string {
  const sum = p.pointsBonusMatch > 0 ? `(${p.pointsBase} base + ${p.pointsBonusMatch} bonus)` : `(${p.pointsBase} base)`;
  const multi = p.pointsMultiplier !== 1 ? ` × ${p.pointsMultiplier}` : '';
  const penalty = p.pointsPenalty > 0 ? ` − ${p.pointsPenalty}` : '';
  return `${sum}${multi}${penalty} = ${p.pointsEarned ?? 0} pts`;
}

export type BadgeState = { tone: 'pending' } | { tone: 'won' | 'lost'; points: number };

export function predictionBadge(p: Pick<PredictionListItem, 'scoringStatus' | 'pointsEarned'>): BadgeState {
  if (p.scoringStatus !== 'SCORED') return { tone: 'pending' };
  const points = p.pointsEarned ?? 0;
  return { tone: points > 0 ? 'won' : 'lost', points };
}

export type StatusKey = 'tous' | 'attente' | 'gagnes' | 'rates';
export const STATUS_KEYS: StatusKey[] = ['tous', 'attente', 'gagnes', 'rates'];

// Comme MyPredictionsScreen : « Gagnés » et « Ratés » demandent les pronos calculés puis trient sur les points.
export function statusFilter(key: string): { api: string | undefined; keep: ((p: Pick<PredictionListItem, 'pointsEarned'>) => boolean) | undefined } {
  if (key === 'attente') return { api: 'pending', keep: undefined };
  if (key === 'gagnes') return { api: 'scored', keep: (p) => (p.pointsEarned ?? 0) > 0 };
  if (key === 'rates') return { api: 'scored', keep: (p) => p.pointsEarned === 0 };
  return { api: undefined, keep: undefined };
}
