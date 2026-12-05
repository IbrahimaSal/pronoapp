import type { BreakdownEntry } from '@matchflair/shared-types/prediction.types';

// Sections du détail des points (ScoringBreakdownScreen) : préfixe de la clé de règle, le reste en base. Les clés
// sont en minuscules (`penalty_exact_opposite`) : le mobile compare en majuscules et range tout en base.
export function groupBreakdown(entries: BreakdownEntry[]) {
  const groups = { base: [] as BreakdownEntry[], bonus: [] as BreakdownEntry[], multiplier: [] as BreakdownEntry[], penalty: [] as BreakdownEntry[] };
  for (const e of entries) {
    const key = e.ruleKey.toLowerCase();
    if (key.startsWith('bonus')) groups.bonus.push(e);
    else if (key.startsWith('penalty')) groups.penalty.push(e);
    else if (key.startsWith('multi')) groups.multiplier.push(e);
    else groups.base.push(e);
  }
  return groups;
}
