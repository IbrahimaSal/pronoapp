import { Injectable, Logger } from '@nestjs/common';
import { FixtureStatus } from '@prisma/client-ds';
import { FdMatch } from '../footballdata/football-data.types';
import { getAdapter } from './adapters/adapter.registry';
import { FixtureRepository } from './repositories/fixture.repository';
import { FixtureStateMachine } from './state-machine/fixture.state-machine';

@Injectable()
export class FixtureUpsertService {
  private readonly logger = new Logger(FixtureUpsertService.name);

  constructor(
    private readonly repo: FixtureRepository,
    private readonly stateMachine: FixtureStateMachine,
  ) {}

  async upsertFixture(
    sport: string,
    rawMatch: FdMatch,
  ): Promise<'created' | 'updated' | 'skipped'> {
    const adapter = getAdapter(sport);

    const externalMatchId = adapter.toMatchExternalId(rawMatch);
    const competitionCode = adapter.toCompetitionExternalId(rawMatch);
    const seasonYear     = adapter.toSeasonYear(rawMatch);

    const sportRecord = await this.repo.findSportBySlug(sport.toUpperCase() as any);
    if (!sportRecord) {
      this.logger.warn(`upsertFixture: sport ${sport} not found in DB`);
      return 'skipped';
    }

    const competition = await this.repo.findCompetitionByExternalIdAndSeason(
      sportRecord.id,
      competitionCode,
      seasonYear,
    );
    if (!competition) {
      this.logger.debug(`upsertFixture: competition ${competitionCode}/${seasonYear} not in DB — skipping`);
      return 'skipped';
    }

    const participants = adapter.toParticipants(rawMatch);

    // Skip TBD fixtures (knock-out matches where teams aren't determined yet)
    if (!participants.homeName || !participants.awayName) {
      this.logger.debug(`upsertFixture: TBD teams for ${externalMatchId} — skipping`);
      return 'skipped';
    }

    const newStatus   = adapter.toFixtureStatus(rawMatch);
    const scheduledAt = adapter.toScheduledAt(rawMatch);
    const kickoffConfirmed = adapter.toKickoffConfirmed(rawMatch);

    const existing = await this.repo.findFixtureByExternalId(sportRecord.id, externalMatchId);

    if (!existing) {
      await this.repo.createFixture({
        sport_id:       sportRecord.id,
        competition_id: competition.id,
        external_id:    externalMatchId,
        home_name:      participants.homeName,
        away_name:      participants.awayName,
        home_logo:      participants.homeLogo ?? undefined,
        away_logo:      participants.awayLogo ?? undefined,
        scheduled_at:   scheduledAt,
        kickoff_confirmed: kickoffConfirmed,
        status:         newStatus,
        home_score:     adapter.toHomeScore(rawMatch),
        away_score:     adapter.toAwayScore(rawMatch),
        matchday:       adapter.toMatchday(rawMatch),
        round:          adapter.toRound(rawMatch),
      });
      return 'created';
    }

    // The provider publishes placeholder kick-offs early in the season, then the real ones.
    const matchday = adapter.toMatchday(rawMatch);
    const round    = adapter.toRound(rawMatch);
    if (
      existing.scheduled_at.getTime() !== scheduledAt.getTime() ||
      existing.kickoff_confirmed !== kickoffConfirmed ||
      existing.matchday !== matchday ||
      existing.round !== round
    ) {
      await this.repo.updateFixtureSchedule(existing.id, { scheduled_at: scheduledAt, kickoff_confirmed: kickoffConfirmed, matchday, round });
    }

    // Apply state machine for live transitions
    const currentStatus = existing.status as FixtureStatus;
    if (currentStatus !== newStatus) {
      const hash = adapter.toLiveHash(rawMatch);
      await this.stateMachine.transition(existing.id, newStatus, hash);
    } else if (newStatus === 'LIVE') {
      const hash = adapter.toLiveHash(rawMatch);
      const homeScore = adapter.toHomeScore(rawMatch);
      const awayScore = adapter.toAwayScore(rawMatch);
      await Promise.all([
        this.stateMachine.updateLiveHash(existing.id, hash),
        this.repo.updateFixtureStatus(existing.id, {
          status: 'LIVE',
          ...(homeScore !== null ? { home_score: homeScore } : {}),
          ...(awayScore !== null ? { away_score: awayScore } : {}),
        }),
      ]);
    } else if (newStatus === 'SCHEDULED' && currentStatus === 'SCHEDULED' && scheduledAt < new Date()) {
      // Kick-off has passed but provider API is still lagging on the status.
      // If a score is present, the match has started — force LIVE.
      const homeScore = adapter.toHomeScore(rawMatch);
      const awayScore = adapter.toAwayScore(rawMatch);
      if (homeScore !== null && awayScore !== null) {
        const hash = adapter.toLiveHash(rawMatch);
        await this.stateMachine.transition(existing.id, 'LIVE', hash);
        this.logger.log(`upsertFixture: forced SCHEDULED → LIVE for ${existing.id} (provider lag)`);
      }
    }

    return 'updated';
  }
}
