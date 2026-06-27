export function computeOddsMultiplier(odds: number | null | undefined, isDraw: boolean): number {
  if (isDraw) return 1.4;
  if (!odds || odds <= 0) return 1.0;
  if (odds < 1.3) return 0.8;
  if (odds <= 1.6) return 1.0;
  if (odds <= 2.2) return 1.3;
  if (odds <= 3.0) return 1.6;
  if (odds <= 5.0) return 2.0;
  return 2.5;
}
