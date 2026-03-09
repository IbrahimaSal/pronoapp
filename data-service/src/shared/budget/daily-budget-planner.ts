import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { ApiKeyPool } from '../key-pool/api-key-pool';
import { BudgetPlan, SportAllocation } from './budget-plan.model';

// Default estimated live minutes per sport (conservative baseline)
const DEFAULT_LIVE_MIN: Record<string, number> = {
  football: 300,   // 5h typical busy day
  basketball: 180, // 3h NBA
  rugby: 120,      // 2h (mainly weekends)
  tennis: 240,     // 4h tournaments
};

// Football gets 2× weight vs NBA when budget is scarce
const PRIORITIES: Record<string, number> = {
  football: 2,
  basketball: 1,
  rugby: 0,  // fixed 5min, allocated first
  tennis: 0, // TheSportsDB, external budget
};

// [minMs, maxMs] per sport
const INTERVAL_BOUNDS: Record<string, [number, number]> = {
  football:   [10_000,  120_000], // 10s → 2min
  basketball: [30_000,  300_000], // 30s → 5min (degrades first)
  rugby:      [300_000, 300_000], // fixed 5min
  tennis:     [120_000, 120_000], // fixed 2min (TheSportsDB)
};

@Injectable()
export class DailyBudgetPlanner {
  private readonly logger = new Logger(DailyBudgetPlanner.name);

  private currentPlan: BudgetPlan | null = null;
  private liveMinEstimates = { ...DEFAULT_LIVE_MIN };
  private activeSports = new Set<string>();
  private liveMatchCounts: Record<string, number> = {};

  constructor(private readonly pool: ApiKeyPool) {
    this.buildPlan();
  }

  @Cron('5 0 * * *') // 00h05 — reset daily
  handleDailyReset(): void {
    this.liveMinEstimates = { ...DEFAULT_LIVE_MIN };
    this.activeSports.clear();
    this.liveMatchCounts = {};
    this.buildPlan();
    this.logger.log('Daily budget reset');
  }

  /**
   * Called by AbstractPollingStrategy when a match starts.
   * Re-evaluates the budget plan with updated live time estimates.
   */
  onMatchStarted(sport: string, estimatedDurationMin = 105): void {
    this.activeSports.add(sport);
    this.liveMatchCounts[sport] = (this.liveMatchCounts[sport] ?? 0) + 1;
    this.liveMinEstimates[sport] = Math.max(
      this.liveMinEstimates[sport] ?? 0,
      estimatedDurationMin,
    );
    this.buildPlan();
  }

  /**
   * Called by AbstractPollingStrategy when a match ends.
   * If no more live matches for this sport, triggers redistribution.
   */
  onMatchEnded(sport: string, remainingLiveMin: number): void {
    this.liveMatchCounts[sport] = Math.max(0, (this.liveMatchCounts[sport] ?? 1) - 1);
    this.liveMinEstimates[sport] = remainingLiveMin;

    if ((this.liveMatchCounts[sport] ?? 0) === 0) {
      this.activeSports.delete(sport);
      const otherActive = [...this.activeSports].filter((s) => s !== sport);
      if (otherActive.length > 0) {
        this.pool.redistribute(sport, otherActive);
      }
    }

    this.buildPlan();
  }

  /**
   * Force a replan with explicit fixture-based live minute estimates.
   * Used after fetching today's fixture schedule.
   */
  replan(liveMinutes: Partial<Record<string, number>>): void {
    for (const [sport, min] of Object.entries(liveMinutes)) {
      this.liveMinEstimates[sport] = min ?? 0;
    }
    this.buildPlan();
  }

  /**
   * Returns the current polling interval for a sport.
   * Called on every tick by AbstractPollingStrategy.
   */
  getIntervalMs(sport: string): number {
    return this.currentPlan?.allocations[sport]?.intervalMs ?? INTERVAL_BOUNDS[sport]?.[1] ?? 60_000;
  }

  getCurrentPlan(): BudgetPlan | null {
    return this.currentPlan;
  }

  private buildPlan(): void {
    const totalBudget = this.pool.getTotalDailyBudget();
    const warnings: string[] = [];

    const footMin  = this.liveMinEstimates['football']   ?? 0;
    const nbaMin   = this.liveMinEstimates['basketball'] ?? 0;
    const rugbyMin = this.liveMinEstimates['rugby']      ?? 0;
    const tennisMin = this.liveMinEstimates['tennis']    ?? 0;

    // ── Rugby: fixed 5min, allocated first (small cost) ──────────────────
    const rugbyInterval = INTERVAL_BOUNDS['rugby'][0];
    const rugbyQuota = Math.ceil((rugbyMin * 60_000) / rugbyInterval);
    const remaining = Math.max(0, totalBudget - rugbyQuota);

    // ── Football (×2) + NBA (×1) weighted allocation ─────────────────────
    const footWeight = footMin * PRIORITIES['football'];
    const nbaWeight  = nbaMin  * PRIORITIES['basketball'];
    const totalWeight = footWeight + nbaWeight;

    let footQuota = 0;
    let nbaQuota  = 0;

    if (totalWeight > 0) {
      footQuota = Math.floor(remaining * (footWeight / totalWeight));
      nbaQuota  = remaining - footQuota;
    } else if (footMin > 0) {
      footQuota = remaining;
    } else if (nbaMin > 0) {
      nbaQuota = remaining;
    }

    // ── Calculate achievable intervals ────────────────────────────────────
    const calcInterval = (
      liveMin: number,
      quota: number,
      [min, max]: [number, number],
    ): number => {
      if (liveMin === 0 || quota === 0) return max;
      const raw = Math.round((liveMin * 60_000) / quota);
      return Math.max(min, Math.min(raw, max));
    };

    const footInterval  = calcInterval(footMin,  footQuota,  INTERVAL_BOUNDS['football']);
    const nbaInterval   = calcInterval(nbaMin,   nbaQuota,   INTERVAL_BOUNDS['basketball']);
    const tennisInterval = INTERVAL_BOUNDS['tennis'][0]; // always fixed

    if (footInterval  > 60_000) warnings.push(`football degraded to ${Math.round(footInterval / 1000)}s`);
    if (nbaInterval   > 60_000) warnings.push(`basketball degraded to ${Math.round(nbaInterval / 1000)}s`);

    const allocations: Record<string, SportAllocation> = {
      football:   { quota: footQuota,  intervalMs: footInterval,   estimatedLiveMin: footMin,   priority: 2 },
      basketball: { quota: nbaQuota,   intervalMs: nbaInterval,    estimatedLiveMin: nbaMin,    priority: 1 },
      rugby:      { quota: rugbyQuota, intervalMs: rugbyInterval,  estimatedLiveMin: rugbyMin,  priority: 0 },
      tennis:     { quota: Infinity,   intervalMs: tennisInterval, estimatedLiveMin: tennisMin, priority: 0 },
    };

    // Push quotas into the pool so getBestKey can enforce them
    this.pool.setQuota('football',   footQuota,  footInterval,  footMin);
    this.pool.setQuota('basketball', nbaQuota,   nbaInterval,   nbaMin);
    this.pool.setQuota('rugby',      rugbyQuota, rugbyInterval, rugbyMin);

    this.currentPlan = { generatedAt: new Date(), totalBudget, allocations, warnings };

    if (warnings.length > 0) this.logger.warn(warnings.join(' | '));
    this.logger.log(
      `Budget plan → foot: ${Math.round(footInterval / 1000)}s (${footQuota} req) | ` +
      `nba: ${Math.round(nbaInterval / 1000)}s (${nbaQuota} req) | ` +
      `rugby: ${Math.round(rugbyInterval / 1000)}s (${rugbyQuota} req)`,
    );
  }
}
