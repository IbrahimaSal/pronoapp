import { Injectable } from '@nestjs/common';
import { AbstractPollingStrategy } from '../_base/abstract-polling.strategy';
import { NormalizedMatch } from '../_base/normalized-match';
import { ApiSportsClient } from '../../shared/providers/api-sports.client';
import { DailyBudgetPlanner } from '../../shared/budget/daily-budget-planner';

const LIVE_STATUSES   = new Set(['1H', '2H', 'HT', 'ET', 'BT']);
const FINISH_STATUSES = new Set(['FT', 'AET']);

@Injectable()
export class ApiSportsRugbyPollingStrategy extends AbstractPollingStrategy {
  readonly sport = 'rugby';

  constructor(
    private readonly client: ApiSportsClient,
    planner: DailyBudgetPlanner,
  ) {
    super(planner);
  }

  async fetchMatches(): Promise<NormalizedMatch[]> {
    const raw = await this.client.fetchLiveMatches('rugby');
    return raw.map((m) => ({
      id:              String(m.id),
      sport:           'rugby',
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
