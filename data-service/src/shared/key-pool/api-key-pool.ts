import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface KeyEntry {
  id: string;
  apiKey: string;
  used: number;
  timestamps: number[];
  resetAt: Date;
}

export interface KeyStatus {
  id: string;
  used: number;
  limit: number;
  remaining: number;
  rateLimitUsedLastMin: number;
}

export interface SportQuota {
  quota: number;
  used: number;
  intervalMs: number;
  liveMinRemaining: number;
}

@Injectable()
export class ApiKeyPool {
  private readonly logger = new Logger(ApiKeyPool.name);
  private readonly DAILY_LIMIT = 100;
  private readonly RATE_PER_MIN = 10;

  private readonly keys: KeyEntry[];
  private readonly quotas = new Map<string, SportQuota>();

  constructor(private readonly config: ConfigService) {
    const raw = [
      config.get<string>('API_SPORTS_KEY_1'),
      config.get<string>('API_SPORTS_KEY_2'),
      config.get<string>('API_SPORTS_KEY_3'),
    ].filter(Boolean) as string[];

    if (raw.length === 0) throw new Error('No API_SPORTS_KEY_* configured');

    this.keys = raw.map((apiKey, i) => ({
      id: `key${i + 1}`,
      apiKey,
      used: 0,
      timestamps: [],
      resetAt: this.nextMidnight(),
    }));

    this.logger.log(
      `Pool initialized: ${this.keys.length} keys, ${this.keys.length * this.DAILY_LIMIT} req/day total`,
    );
  }

  /**
   * Called by DailyBudgetPlanner to set the daily quota for a sport.
   * Preserves the used counter across replans.
   */
  setQuota(sport: string, quota: number, intervalMs: number, liveMinRemaining: number): void {
    const existing = this.quotas.get(sport);
    this.quotas.set(sport, {
      quota,
      used: existing?.used ?? 0,
      intervalMs,
      liveMinRemaining,
    });
  }

  /**
   * Returns the least-used key that passes both daily budget and rate limit guards.
   * Returns null if the sport quota is exhausted or no key is available.
   */
  getBestKey(sport: string): { id: string; apiKey: string } | null {
    this.resetIfNeeded();

    const quota = this.quotas.get(sport);
    if (quota && quota.used >= quota.quota) {
      this.logger.warn(`[${sport}] quota exhausted (${quota.used}/${quota.quota})`);
      return null;
    }

    const now = Date.now();
    const candidate = this.keys
      .filter((k) => {
        if (k.used >= this.DAILY_LIMIT) return false;
        const recentCount = k.timestamps.filter((t) => now - t < 60_000).length;
        return recentCount < this.RATE_PER_MIN;
      })
      .sort((a, b) => a.used - b.used)[0]; // least used first

    return candidate ? { id: candidate.id, apiKey: candidate.apiKey } : null;
  }

  /**
   * Records a consumed request for a given key and sport.
   */
  track(keyId: string, sport: string): void {
    const key = this.keys.find((k) => k.id === keyId);
    if (!key) return;

    key.used++;
    key.timestamps.push(Date.now());
    // Keep only last 2 min of timestamps
    key.timestamps = key.timestamps.filter((t) => Date.now() - t < 120_000);

    const quota = this.quotas.get(sport);
    if (quota) quota.used++;
  }

  canRequest(sport: string): boolean {
    return this.getBestKey(sport) !== null;
  }

  getTotalDailyBudget(): number {
    return this.keys.length * this.DAILY_LIMIT;
  }

  getTotalUsed(): number {
    return this.keys.reduce((sum, k) => sum + k.used, 0);
  }

  /**
   * When a sport goes inactive, redistribute its unused quota to active sports
   * proportionally to their remaining live time.
   */
  redistribute(finishedSport: string, activeSports: string[]): void {
    const finished = this.quotas.get(finishedSport);
    if (!finished) return;

    const surplus = finished.quota - finished.used;
    if (surplus <= 0 || activeSports.length === 0) return;

    const totalMinRemaining = activeSports.reduce(
      (sum, s) => sum + (this.quotas.get(s)?.liveMinRemaining ?? 0),
      0,
    );
    if (totalMinRemaining === 0) return;

    for (const sport of activeSports) {
      const q = this.quotas.get(sport);
      if (!q) continue;

      const share = Math.floor(surplus * (q.liveMinRemaining / totalMinRemaining));
      if (share <= 0) continue;

      q.quota += share;
      // Interval can only improve (decrease) after redistribution
      if (q.liveMinRemaining > 0) {
        const improved = Math.round((q.liveMinRemaining * 60_000) / q.quota);
        q.intervalMs = Math.max(q.intervalMs * 0.5, Math.min(q.intervalMs, improved));
      }
      this.logger.log(
        `Redistributed ${share} req from ${finishedSport} → ${sport} ` +
          `(quota ${q.quota}, interval ${Math.round(q.intervalMs / 1000)}s)`,
      );
    }

    // Lock the finished sport at what it actually consumed
    finished.quota = finished.used;
  }

  getStatus(): { keys: KeyStatus[]; quotas: Record<string, SportQuota> } {
    const now = Date.now();
    return {
      keys: this.keys.map((k) => ({
        id: k.id,
        used: k.used,
        limit: this.DAILY_LIMIT,
        remaining: this.DAILY_LIMIT - k.used,
        rateLimitUsedLastMin: k.timestamps.filter((t) => now - t < 60_000).length,
      })),
      quotas: Object.fromEntries(this.quotas),
    };
  }

  private resetIfNeeded(): void {
    const now = new Date();
    for (const key of this.keys) {
      if (key.resetAt <= now) {
        key.used = 0;
        key.timestamps = [];
        key.resetAt = this.nextMidnight();
        this.logger.log(`Key ${key.id} daily reset`);
      }
    }
    for (const quota of this.quotas.values()) {
      quota.used = 0;
    }
  }

  private nextMidnight(): Date {
    const d = new Date();
    d.setUTCHours(24, 0, 0, 0);
    return d;
  }
}
