import { Logger, OnModuleDestroy } from '@nestjs/common';
import { LiveStrategy, StrategyType } from '../../domain/ports/live.strategy';
import { UnifiedScoreEvent } from '../../domain/models/unified-score-event';
import { UnifiedIncident } from '../../domain/models/unified-incident';
import { DailyBudgetPlanner } from '../../shared/budget/daily-budget-planner';
import { NormalizedMatch } from './normalized-match';

const MATCH_DURATION_MIN: Record<string, number> = {
  football:   105,
  basketball: 150,
  rugby:      100,
  tennis:     120,
};

export abstract class AbstractPollingStrategy implements LiveStrategy, OnModuleDestroy {
  readonly type: StrategyType = 'polling';
  abstract readonly sport: string;

  protected readonly logger = new Logger(this.constructor.name);

  private handle: NodeJS.Timeout | null = null;
  private connected = false;

  // Current snapshot: matchId → match state
  private snapshot = new Map<string, NormalizedMatch>();

  protected scoreHandlers:      Array<(e: UnifiedScoreEvent) => void> = [];
  protected incidentHandlers:   Array<(e: UnifiedIncident) => void>   = [];
  protected matchStartHandlers: Array<(id: string) => void>            = [];
  protected matchEndHandlers:   Array<(id: string) => void>            = [];

  constructor(protected readonly planner: DailyBudgetPlanner) {}

  /**
   * Each concrete strategy fetches its sport's live matches
   * and returns them in the NormalizedMatch format.
   */
  abstract fetchMatches(): Promise<NormalizedMatch[]>;

  async connect(_competitionIds: string[]): Promise<void> {
    if (this.connected) return;
    this.connected = true;
    this.logger.log(`[${this.sport}] Polling strategy connected`);
    this.scheduleNext();
  }

  async disconnect(): Promise<void> {
    this.connected = false;
    if (this.handle) {
      clearTimeout(this.handle);
      this.handle = null;
    }
    this.logger.log(`[${this.sport}] Polling strategy disconnected`);
  }

  isConnected(): boolean {
    return this.connected;
  }

  onScore(handler: (e: UnifiedScoreEvent) => void): void {
    this.scoreHandlers.push(handler);
  }

  onIncident(handler: (e: UnifiedIncident) => void): void {
    this.incidentHandlers.push(handler);
  }

  onMatchStart(handler: (id: string) => void): void {
    this.matchStartHandlers.push(handler);
  }

  onMatchEnd(handler: (id: string) => void): void {
    this.matchEndHandlers.push(handler);
  }

  onModuleDestroy(): void {
    void this.disconnect();
  }

  /**
   * Recursive setTimeout — automatically picks up updated intervals
   * from the DailyBudgetPlanner on every cycle without restarting the loop.
   */
  private scheduleNext(): void {
    if (!this.connected) return;
    const intervalMs = this.planner.getIntervalMs(this.sport);
    this.logger.log(`[${this.sport}] Next poll in ${Math.round(intervalMs / 1000)}s`);
    this.handle = setTimeout(async () => {
      await this.tick();
      this.scheduleNext();
    }, intervalMs);
  }

  private async tick(): Promise<void> {
    try {
      this.logger.log(`[${this.sport}] Polling...`);
      const current = await this.fetchMatches();
      const live = current.filter((m) => m.status === 'live');
      this.logger.log(
        `[${this.sport}] ${current.length} match(es) | ${live.length} live` +
          (live.length
            ? ': ' + live.map((m) => `${m.homeTeam} ${m.homeScore}-${m.awayScore} ${m.awayTeam}`).join(', ')
            : ''),
      );
      this.diffAndEmit(current);
      this.updateSnapshot(current);
    } catch (err: unknown) {
      this.logger.error(`[${this.sport}] tick error: ${(err as Error).message}`);
    }
  }

  private diffAndEmit(current: NormalizedMatch[]): void {
    const currentMap = new Map(current.map((m) => [m.id, m]));

    // ── Match start: appeared as live and not in snapshot ─────────────────
    for (const match of current) {
      if (match.status === 'live' && !this.snapshot.has(match.id)) {
        this.logger.log(`[${this.sport}] Match started: ${match.homeTeam} vs ${match.awayTeam}`);
        this.matchStartHandlers.forEach((h) => h(match.id));
        this.planner.onMatchStarted(this.sport, MATCH_DURATION_MIN[this.sport] ?? 105);
      }
    }

    // ── Score change: match was live and score differs ─────────────────────
    for (const match of current) {
      if (match.status !== 'live') continue;
      const prev = this.snapshot.get(match.id);
      if (!prev) continue;

      if (prev.homeScore !== match.homeScore || prev.awayScore !== match.awayScore) {
        const event: UnifiedScoreEvent = {
          eventId:   match.id,
          sport:     this.sport,
          homeScore: match.homeScore,
          awayScore: match.awayScore,
          minute:    match.elapsed ?? undefined,
          isLive:    true,
          updatedAt: new Date(),
        };
        this.scoreHandlers.forEach((h) => h(event));
        this.logger.debug(
          `[${this.sport}] Score update ${match.id}: ${match.homeScore}-${match.awayScore}`,
        );
      }
    }

    // ── Match end: was live in snapshot, now gone or finished ──────────────
    for (const [id, prev] of this.snapshot) {
      if (prev.status !== 'live') continue;
      const curr = currentMap.get(id);
      if (!curr || curr.status === 'finished') {
        this.logger.log(`[${this.sport}] Match ended: ${id}`);
        this.matchEndHandlers.forEach((h) => h(id));
        const remainingMin = this.estimateRemainingLiveMin(currentMap);
        this.planner.onMatchEnded(this.sport, remainingMin);
      }
    }
  }

  private updateSnapshot(current: NormalizedMatch[]): void {
    this.snapshot.clear();
    for (const m of current) this.snapshot.set(m.id, m);
  }

  /**
   * Estimates remaining live minutes across all currently live matches.
   * Used to inform the budget planner after a match ends.
   */
  private estimateRemainingLiveMin(current: Map<string, NormalizedMatch>): number {
    const duration = MATCH_DURATION_MIN[this.sport] ?? 105;
    let total = 0;
    for (const m of current.values()) {
      if (m.status === 'live') {
        total += Math.max(0, duration - (m.elapsed ?? 0));
      }
    }
    return Math.round(total);
  }
}
