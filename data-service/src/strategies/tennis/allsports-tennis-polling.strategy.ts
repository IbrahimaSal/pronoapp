import { Injectable } from '@nestjs/common';
import { AbstractPollingStrategy } from '../_base/abstract-polling.strategy';
import { NormalizedMatch } from '../_base/normalized-match';
import { AllSportsClient } from '../../shared/providers/allsports.client';
import { DailyBudgetPlanner } from '../../shared/budget/daily-budget-planner';

@Injectable()
export class AllSportsTennisPollingStrategy extends AbstractPollingStrategy {
  readonly sport = 'tennis';

  constructor(
    private readonly client: AllSportsClient,
    planner: DailyBudgetPlanner,
  ) {
    super(planner);
  }

  async fetchMatches(): Promise<NormalizedMatch[]> {
    const raw = await this.client.fetchLiveTennis();

    return raw.map((m) => {
      const score = this.client.parseSetsScore(m.event_final_result);
      return {
        id:              String(m.event_key),
        sport:           'tennis',
        homeTeam:        m.event_first_player,
        awayTeam:        m.event_second_player,
        homeScore:       score.home,
        awayScore:       score.away,
        status:          m.event_live === '1'                   ? 'live'
                       : m.event_winner !== null                ? 'finished'
                       : this.client.isFinished(m.event_status) ? 'finished'
                       : 'scheduled',
        elapsed:         null,
        competitionId:   String(m.league_key),
        competitionName: m.league_name,
      };
    });
  }
}
