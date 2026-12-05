import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { FixtureStatus } from '@prisma/client';
import {
  EVENT_REPOSITORY,
  EventRepositoryContract,
  FixtureWithRelations,
} from '../domain/contracts/event.repository.contract';
import {
  LEAGUE_REPOSITORY,
  LeagueRepositoryContract,
} from '../../leagues/domain/contracts/league.repository.contract';
import { ScoringService } from '../../scoring/application/scoring.service';

@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);

  constructor(
    @Inject(EVENT_REPOSITORY)
    private readonly eventRepo: EventRepositoryContract,
    @Inject(LEAGUE_REPOSITORY)
    private readonly leagueRepo: LeagueRepositoryContract,
    private readonly scoringService: ScoringService,
  ) {}

  async findAll(filters?: { status?: FixtureStatus; sportSlug?: string; competitionId?: string; trackedOnly?: boolean }) {
    const events = await this.eventRepo.findAll(filters);
    return events.map(this.formatFixture);
  }

  async findResults(filters?: { sportSlug?: string; limit?: number; skip?: number; competitionId?: string; trackedOnly?: boolean }) {
    const events = await this.eventRepo.findResults(filters);
    return events.map(this.formatFixture);
  }

  async findUpcoming(limit?: number) {
    const events = await this.eventRepo.findUpcoming(limit);
    return events.map(this.formatFixture);
  }

  async findMyUpcoming(userId: string, limit?: number) {
    const leagues = await this.leagueRepo.findByUserId(userId);
    if (leagues.length === 0) return [];

    const competitionIds: string[] = [];
    for (const league of leagues) {
      const competitions = await this.leagueRepo.findCompetitions(league.id);
      competitionIds.push(...competitions.map((c) => c.competitionId));
    }

    const uniqueIds = [...new Set(competitionIds)];
    if (uniqueIds.length === 0) return [];

    const events = await this.eventRepo.findUpcomingByCompetitions(uniqueIds, limit);
    return events.map(this.formatFixture);
  }

  async findTrackedCompetitions(sportSlug?: string) {
    return this.eventRepo.findTrackedCompetitions(sportSlug);
  }

  async findById(id: string) {
    const fixture = await this.eventRepo.findById(id);
    if (!fixture) throw new NotFoundException('Event not found');
    return this.formatFixture(fixture);
  }

  async triggerLiveScoring(fixtureId: string) {
    return this.scoringService.calculateLivePointsForEvent(fixtureId);
  }

  async recalculateAllRanks() {
    return this.scoringService.recalculateAllRanks();
  }

  async triggerScoring(id: string) {
    const fixture = await this.eventRepo.findById(id);
    if (!fixture) throw new NotFoundException('Event not found');

    try {
      const scoring = await this.scoringService.calculatePointsForEvent(id);
      this.logger.log(`Scored ${scoring.predictionsScored} predictions for fixture ${id}`);
      return scoring;
    } catch (error) {
      this.logger.error(`Failed to calculate points for fixture ${id}`, error);
      throw error;
    }
  }

  private formatFixture(f: FixtureWithRelations) {
    return {
      id: f.id,
      externalId: f.externalId,
      startsAt: f.startsAt,
      kickoffConfirmed: f.kickoffConfirmed,
      status: f.status,
      matchday: f.matchday,
      round: f.round,
      homeCompetitor: f.homeCompetitor,
      awayCompetitor: f.awayCompetitor,
      competition: f.competition,
      sportSlug: f.sportSlug,
      result: (f.homeScore !== null && f.awayScore !== null)
        ? { homeScore: f.homeScore, awayScore: f.awayScore }
        : null,
      homeScore: f.homeScore,
      awayScore: f.awayScore,
      minute: f.minute,
      period: f.period,
      oddsHome: f.oddsHome,
      oddsDraw: f.oddsDraw,
      oddsAway: f.oddsAway,
    };
  }
}
