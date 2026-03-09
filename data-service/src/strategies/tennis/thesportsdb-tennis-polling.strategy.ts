import { Injectable } from '@nestjs/common';
import { AbstractPollingStrategy } from '../_base/abstract-polling.strategy';
import { NormalizedMatch } from '../_base/normalized-match';
import { TheSportsDbClient } from '../../shared/providers/thesportsdb.client';
import { DailyBudgetPlanner } from '../../shared/budget/daily-budget-planner';

@Injectable()
export class TheSportsDbTennisPollingStrategy extends AbstractPollingStrategy {
  readonly sport = 'tennis';

  constructor(
    private readonly client: TheSportsDbClient,
    planner: DailyBudgetPlanner,
  ) {
    super(planner);
  }

  async fetchMatches(): Promise<NormalizedMatch[]> {
    const raw = await this.client.fetchLiveTennis();
    return raw.map((m) => ({
      id:              m.idEvent,
      sport:           'tennis',
      homeTeam:        m.strHomeTeam,
      awayTeam:        m.strAwayTeam,
      homeScore:       parseInt(m.intHomeScore ?? '0', 10) || 0,
      awayScore:       parseInt(m.intAwayScore ?? '0', 10) || 0,
      status:          m.strStatus === 'Not Started'       ? 'scheduled'
                     : this.client.isFinished(m.strStatus) ? 'finished'
                     : 'live',
      elapsed:         null,
      competitionId:   m.strLeague,
      competitionName: m.strLeague,
    }));
  }
}
