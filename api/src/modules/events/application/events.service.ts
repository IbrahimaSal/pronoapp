import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { FixtureStatus } from '@prisma/client';
import {
  EVENT_REPOSITORY,
  EventRepositoryContract,
  FixtureDetails,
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

  private static readonly EMPTY_DETAILS: FixtureDetails = { events: [], stats: [], lineups: null, playerStats: null, enrichedAt: null, scores: [] };

  constructor(
    @Inject(EVENT_REPOSITORY)
    private readonly eventRepo: EventRepositoryContract,
    @Inject(LEAGUE_REPOSITORY)
    private readonly leagueRepo: LeagueRepositoryContract,
    private readonly scoringService: ScoringService,
    @InjectQueue('fixture-enrichment')
    private readonly enrichmentQueue: Queue,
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

  async getDetails(id: string): Promise<FixtureDetails> {
    const fixture = await this.eventRepo.findById(id);
    if (!fixture) throw new NotFoundException('Event not found');

    const details = await this.eventRepo.findDetails(id);

    if (fixture.status === 'FINISHED' && details?.enrichedAt == null) {
      await this.enrichmentQueue.add(
        'enrich',
        { fixtureId: id, sport: fixture.sportSlug.toUpperCase() },
        { attempts: 3, backoff: { type: 'exponential', delay: 5000 } },
      );
    }

    return details ?? EventsService.EMPTY_DETAILS;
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
      status: f.status,
      matchday: f.matchday,
      round: f.round,
      homeCompetitor: f.homeCompetitor,
      awayCompetitor: f.awayCompetitor,
      competition: f.competition,
      sportSlug: f.sportSlug,
      // Legacy result format for mobile compatibility
      result: (f.homeScore !== null && f.awayScore !== null)
        ? { homeScore: f.homeScore, awayScore: f.awayScore }
        : null,
      homeScore: f.homeScore,
      awayScore: f.awayScore,
      period: f.period,
      scores: f.scores,
    };
  }
}
