import { Injectable, Logger } from '@nestjs/common';

export type GovernorMode = 'MANUAL' | 'CONTROLLED' | 'AUTO';

interface BudgetEntry {
  count: number;
  resetAt: Date;
}

@Injectable()
export class RequestGovernor {
  private readonly logger = new Logger(RequestGovernor.name);
  private mode: GovernorMode = 'MANUAL';
  private budgets = new Map<string, BudgetEntry>();
  private readonly dailyLimits: Record<string, number> = {
    'sportdevs.rest': 300,
  };

  setMode(mode: GovernorMode): void {
    this.mode = mode;
    this.logger.log(`Governor mode set to ${mode}`);
  }

  getMode(): GovernorMode {
    return this.mode;
  }

  canRequest(provider: string): boolean {
    if (this.mode === 'AUTO') return true;

    const limit = this.dailyLimits[provider];
    if (!limit) return true;

    const entry = this.getOrCreateEntry(provider);
    return entry.count < limit;
  }

  track(provider: string): void {
    const entry = this.getOrCreateEntry(provider);
    entry.count++;
  }

  getBudget(): Record<string, { used: number; limit: number; resetAt: Date }> {
    const result: Record<string, { used: number; limit: number; resetAt: Date }> = {};
    for (const [provider, limit] of Object.entries(this.dailyLimits)) {
      const entry = this.getOrCreateEntry(provider);
      result[provider] = { used: entry.count, limit, resetAt: entry.resetAt };
    }
    return result;
  }

  private getOrCreateEntry(provider: string): BudgetEntry {
    const now = new Date();
    const existing = this.budgets.get(provider);

    if (existing && existing.resetAt > now) {
      return existing;
    }

    const resetAt = new Date();
    resetAt.setUTCHours(24, 0, 0, 0);
    const entry: BudgetEntry = { count: 0, resetAt };
    this.budgets.set(provider, entry);
    return entry;
  }
}
