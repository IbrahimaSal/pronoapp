import type { CompetitionSummary } from '@matchflair/shared-types/competition.types';

export type CompetitionStatus = 'aVenir' | 'enCours' | 'terminee';

export function competitionStatus({
  finishedCount,
  scheduledCount,
}: Pick<CompetitionSummary, 'finishedCount' | 'scheduledCount'>): CompetitionStatus {
  if (scheduledCount === 0 && finishedCount > 0) return 'terminee';
  if (finishedCount === 0 && scheduledCount > 0) return 'aVenir';
  return 'enCours';
}
