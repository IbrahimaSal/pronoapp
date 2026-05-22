import { Injectable } from '@nestjs/common';
import { FixtureStatus, SportType } from '@prisma/client-ds';
import { AllSportsApiService, RawFixture } from '../allsportsapi/allsportsapi.service';
import { AdapterRegistry } from './adapters/adapter.registry';
import { FixtureStateMachine } from './state-machine/fixture.state-machine';
import { FixtureRepository } from './repositories/fixture.repository';
import { isCurrentSeason } from '../shared/season/season.utils';

@Injectable()
export class FixtureUpsertService {
  constructor(
    private readonly repo: FixtureRepository,
    private readonly adapters: AdapterRegistry,
    private readonly stateMachine: FixtureStateMachine,
  ) {}

  async upsertFixture(sport: SportType, raw: RawFixture, { skipLive = true } = {}): Promise<'created' | 'updated' | 'skipped'> {
    const adapter    = this.adapters.get(sport);
    const dbSport    = await this.repo.upsertSport(sport);
    const dbComp     = await this.repo.findCompetitionByExternalId(
      dbSport.id,
      adapter.toCompetitionExternalId(raw),
    );
    if (!dbComp) return 'skipped'; // Ignore fixtures from competitions not seeded via competitions.json
    if (!isCurrentSeason(sport, raw.league_season)) return 'skipped'; // Mauvaise saison
    const participants = adapter.toParticipants(raw);
    const newStatus    = adapter.toFixtureStatus(raw) as FixtureStatus;
    const scheduledAt  = adapter.toScheduledAt(raw);

    // Skip fixtures past the competition's season end (compare dates only — time component ignored)
    if (dbComp.season_end) {
      const endDate = dbComp.season_end.toISOString().split('T')[0];
      const scheduledDate = scheduledAt.toISOString().split('T')[0];
      if (scheduledDate > endDate) return 'skipped';
    }
    const externalId   = String(raw.event_key);

    const existing = await this.repo.findFixtureByExternalId(dbSport.id, externalId);

    if (skipLive && existing?.status === 'LIVE') return 'skipped';

    if (!existing) {
      const [home, away] = (raw.event_final_result ?? '- -').split(' - ');
      const matchday = raw.event_round
        ? parseInt(raw.event_round.replace(/\D/g, ''), 10) || null
        : null;

      await this.repo.createFixture({
        sport_id:       dbSport.id,
        competition_id: dbComp.id,
        external_id:    externalId,
        home_name:      participants.homeName,
        away_name:      participants.awayName,
        home_logo:      participants.homeLogo,
        away_logo:      participants.awayLogo,
        scheduled_at:   scheduledAt,
        status:         newStatus,
        home_score:     parseInt(home?.trim() ?? '', 10) || null,
        away_score:     parseInt(away?.trim() ?? '', 10) || null,
        matchday:       isNaN(matchday!) ? null : matchday,
        round:          raw.event_round ?? null,
      });
      return 'created';
    } else if (existing.status !== newStatus) {
      const liveHash = adapter.toLiveHash(raw);
      await this.stateMachine.transition(existing.id, newStatus, liveHash);
      return 'updated';
    }
    return 'skipped';
  }
}
