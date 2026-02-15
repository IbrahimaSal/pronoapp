import { Inject, Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { EventStatus } from '@prisma/client';
import {
  EVENT_REPOSITORY,
  EventRepositoryContract,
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

  async findAll(filters?: { seasonId?: string; status?: EventStatus; sportSlug?: string }) {
    const events = await this.eventRepo.findAll(filters);
    return events.map((e) => this.formatEventWithRelations(e));
  }

  async findResults(filters?: { sportSlug?: string; limit?: number }) {
    const events = await this.eventRepo.findResults(filters);
    return events.map((e) => this.formatEventWithRelations(e));
  }

  async findUpcoming(limit?: number) {
    const events = await this.eventRepo.findUpcoming(limit);
    return events.map((e) => this.formatEventWithRelations(e));
  }

  async findMyUpcoming(userId: string, limit?: number) {
    const leagues = await this.leagueRepo.findByUserId(userId);
    if (leagues.length === 0) return [];

    // Build seasonId → leagueNames map
    const seasonLeagueMap = new Map<string, string[]>();
    for (const league of leagues) {
      const seasons = await this.leagueRepo.findSeasons(league.id);
      for (const ls of seasons) {
        const names = seasonLeagueMap.get(ls.seasonId) || [];
        names.push(league.name);
        seasonLeagueMap.set(ls.seasonId, names);
      }
    }

    const seasonIds = Array.from(seasonLeagueMap.keys());
    if (seasonIds.length === 0) return [];

    const events = await this.eventRepo.findUpcomingBySeasons(seasonIds, limit);

    return events.map((e) => ({
      ...this.formatEventWithRelations(e),
      leagueNames: seasonLeagueMap.get(e.season.id) || [],
    }));
  }

  async findById(id: string) {
    const eventWithRel = await this.eventRepo.findById(id);
    if (!eventWithRel) {
      throw new NotFoundException('Event not found');
    }
    return this.formatEventWithRelations(eventWithRel);
  }

  async updateResult(id: string, result: Record<string, any>) {
    const eventWithRel = await this.eventRepo.findById(id);
    if (!eventWithRel) {
      throw new NotFoundException('Event not found');
    }

    if (eventWithRel.event.status === 'CANCELLED') {
      throw new BadRequestException('Cannot update result of a cancelled event');
    }

    const updated = await this.eventRepo.updateResult(id, result, 'FINISHED');

    // Trigger scoring calculation
    try {
      const scoring = await this.scoringService.calculatePointsForEvent(id);
      this.logger.log(`Scored ${scoring.predictionsScored} predictions for event ${id}`);
    } catch (error) {
      this.logger.error(`Failed to calculate points for event ${id}`, error);
    }

    return updated.toJSON();
  }

  private formatEventWithRelations(e: any) {
    return {
      ...e.event.toJSON(),
      homeCompetitor: e.homeCompetitor,
      awayCompetitor: e.awayCompetitor,
      competition: e.competition,
      season: e.season,
      sportSlug: e.sportSlug,
    };
  }
}
