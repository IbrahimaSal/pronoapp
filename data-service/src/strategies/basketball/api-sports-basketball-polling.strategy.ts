import { Injectable } from '@nestjs/common';
import { AbstractPollingStrategy } from '../_base/abstract-polling.strategy';
import { NormalizedMatch } from '../_base/normalized-match';
import { ApiSportsClient } from '../../shared/providers/api-sports.client';
import { DailyBudgetPlanner } from '../../shared/budget/daily-budget-planner';

const LIVE_STATUSES   = new Set(['Q1', 'Q2', 'Q3', 'Q4', 'OT', 'HT', 'BT']);
const FINISH_STATUSES = new Set(['FT', 'AOT']);

@Injectable()
export class ApiSportsBasketballPollingStrategy extends AbstractPollingStrategy {
  readonly sport = 'basketball';

  constructor(
    private readonly client: ApiSportsClient,
    planner: DailyBudgetPlanner,
  ) {
    super(planner);
  }

  async fetchMatches(): Promise<NormalizedMatch[]> {
    const raw = await this.client.fetchLiveMatches('basketball');
    return raw.map((m) => ({
      id:              String(m.id),
      sport:           'basketball',
      homeTeam:        m.homeTeam.name,
      awayTeam:        m.awayTeam.name,
      homeScore:       m.homeScore ?? 0,
      awayScore:       m.awayScore ?? 0,
      status:          LIVE_STATUSES.has(m.status.short)   ? 'live'
                     : FINISH_STATUSES.has(m.status.short) ? 'finished'
                     : 'scheduled',
      elapsed:         m.status.elapsed,
      competitionId:   String(m.competitionId),
      competitionName: m.competitionName,
    }));
  }
}
