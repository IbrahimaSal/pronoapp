import { Injectable, Logger } from '@nestjs/common';
import { FixtureStatus, SportType } from '@prisma/client-ds';
import { AllSportsApiService, RawFixture } from '../allsportsapi/allsportsapi.service';
import { AdapterRegistry } from './adapters/adapter.registry';
import { FixtureStateMachine } from './state-machine/fixture.state-machine';
import { FixtureRepository } from './repositories/fixture.repository';
import { JobProducer } from './producers/job.producer';
import { isCurrentSeason } from '../shared/season/season.utils';

function parseScore(s: string | undefined): number | null {
  const n = parseInt(s?.trim() ?? '', 10);
  return Number.isNaN(n) ? null : n;
}

@Injectable()
export class FixtureUpsertService {
  private readonly logger = new Logger(FixtureUpsertService.name);

  constructor(
    private readonly repo: FixtureRepository,
    private readonly adapters: AdapterRegistry,
    private readonly stateMachine: FixtureStateMachine,
    private readonly jobProducer: JobProducer,
  ) {}

  async upsertFixture(sport: SportType, raw: RawFixture, { skipLive = true } = {}): Promise<'created' | 'updated' | 'skipped'> {
    const adapter    = this.adapters.get(sport);
    const dbSport    = await this.repo.upsertSport(sport);
    const dbComp     = await this.repo.findCompetitionByExternalId(
      dbSport.id,
      adapter.toCompetitionExternalId(raw),
    );
    if (!dbComp) return 'skipped'; // Ignore fixtures from competitions not seeded via competitions.json
    const scheduledAt  = adapter.toScheduledAt(raw);
    if (!isCurrentSeason(sport, raw.league_season, scheduledAt)) return 'skipped'; // Mauvaise saison

    // Auto-extend season_end if a valid fixture is scheduled beyond the stored value.
    // Tournaments publish rounds progressively — season_end set at add-time can be too early.
    if (dbComp.season_end && scheduledAt > dbComp.season_end) {
      this.logger.log(`Extending season_end for "${dbComp.name}" (${dbComp.external_id}): ${dbComp.season_end.toISOString().slice(0, 10)} → ${scheduledAt.toISOString().slice(0, 10)}`);
      await this.repo.extendSeasonEnd(dbComp.id, scheduledAt);
      dbComp.season_end = scheduledAt;
    }

    const participants = adapter.toParticipants(raw);
    const newStatus    = adapter.toFixtureStatus(raw) as FixtureStatus;
    const externalId   = String(raw.event_key);

    const existing = await this.repo.findFixtureByExternalId(dbSport.id, externalId);

    if (skipLive && existing?.status === 'LIVE') return 'skipped';

    if (!existing) {
      const [home, away] = (raw.event_final_result ?? '- -').split(' - ');
      const matchday = raw.event_round
        ? parseInt(raw.event_round.replace(/\D/g, ''), 10) || null
        : null;

      const created = await this.repo.createFixture({
        sport_id:       dbSport.id,
        competition_id: dbComp.id,
        external_id:    externalId,
        home_name:      participants.homeName,
        away_name:      participants.awayName,
        home_logo:      participants.homeLogo,
        away_logo:      participants.awayLogo,
        scheduled_at:   scheduledAt,
        status:         newStatus,
        home_score:     parseScore(home),
        away_score:     parseScore(away),
        matchday:       isNaN(matchday!) ? null : matchday,
        round:          raw.event_round ?? null,
      });

      if (newStatus === 'FINISHED') {
        await this.jobProducer.enqueueEnrichment(created.id, sport);
      }

      return 'created';
    } else if (existing.status !== newStatus) {
      const liveHash = adapter.toLiveHash(raw);
      await this.stateMachine.transition(existing.id, newStatus, liveHash);
      return 'updated';
    } else if ((!existing.home_logo && participants.homeLogo) || (!existing.away_logo && participants.awayLogo)) {
      await this.repo.updateFixtureLogos(existing.id, participants.homeLogo ?? existing.home_logo ?? '', participants.awayLogo ?? null);
      return 'updated';
    } else if (existing.status === 'FINISHED' && existing.home_score === null) {
      // Status unchanged but score is missing — repair it directly (bypasses state machine,
      // no pubsub side-effect needed for an already-finished match)
      const [home, away] = (raw.event_final_result ?? '- -').split(' - ');
      const homeScore = parseScore(home);
      const awayScore = parseScore(away);
      if (homeScore !== null && awayScore !== null) {
        await this.repo.updateFixtureStatus(existing.id, { status: 'FINISHED', home_score: homeScore, away_score: awayScore });
        return 'updated';
      }
    }
    return 'skipped';
  }
}
