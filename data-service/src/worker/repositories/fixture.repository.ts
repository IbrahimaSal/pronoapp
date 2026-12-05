import { Injectable } from '@nestjs/common';
import { DsCompetition, DsFixture, DsSport, FixtureStatus, SportType } from '@prisma/client-ds';
import { PrismaService } from '../../shared/prisma/prisma.service';

export interface CreateFixtureData {
  sport_id:       string;
  competition_id: string;
  external_id:    string;
  home_name:      string;
  away_name:      string;
  home_logo?:     string;
  away_logo?:     string;
  scheduled_at:   Date;
  kickoff_confirmed?: boolean;
  status:         FixtureStatus;
  home_score:     number | null;
  away_score:     number | null;
  matchday:       number | null;
  round:          string | null;
}

export interface UpdateFixtureStatusData {
  status:     FixtureStatus;
  home_score?: number;
  away_score?: number;
  minute?:     number;
  period?:     string;
}

export interface UpdateFixtureScheduleData {
  scheduled_at: Date;
  kickoff_confirmed: boolean;
  matchday:     number | null;
  round:        string | null;
}

export type FixtureWithSport = DsFixture & { sport: DsSport };

@Injectable()
export class FixtureRepository {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Sport ──────────────────────────────────────────────────────────────────

  findSportBySlug(slug: SportType): Promise<DsSport | null> {
    return this.prisma.dsSport.findFirst({ where: { slug } });
  }

  upsertSport(slug: SportType): Promise<DsSport> {
    return this.prisma.dsSport.upsert({
      where:  { slug },
      update: {},
      create: { slug },
    });
  }

  // ─── Competition ─────────────────────────────────────────────────────────────

  upsertCompetition(
    sportId: string,
    externalId: string,
    seasonYear: number,
    name: string,
    country: string,
  ): Promise<DsCompetition> {
    return this.prisma.dsCompetition.upsert({
      where:  { sport_id_external_id_season_year: { sport_id: sportId, external_id: externalId, season_year: seasonYear } },
      update: {},
      create: { sport_id: sportId, external_id: externalId, season_year: seasonYear, name, country },
    });
  }

  findAllCompetitionsForSport(sportId: string): Promise<DsCompetition[]> {
    return this.prisma.dsCompetition.findMany({ where: { sport_id: sportId } });
  }

  findActiveCompetitionsForSport(sportId: string): Promise<DsCompetition[]> {
    return this.prisma.dsCompetition.findMany({ where: { sport_id: sportId, is_active: true } });
  }

  findCompetitionByExternalId(
    sportId: string,
    externalId: string,
  ): Promise<DsCompetition | null> {
    return this.prisma.dsCompetition.findFirst({
      where: { sport_id: sportId, external_id: externalId },
      orderBy: { season_year: 'desc' },
    });
  }

  findCompetitionByExternalIdAndSeason(
    sportId: string,
    externalId: string,
    seasonYear: number,
  ): Promise<DsCompetition | null> {
    return this.prisma.dsCompetition.findUnique({
      where: { sport_id_external_id_season_year: { sport_id: sportId, external_id: externalId, season_year: seasonYear } },
    });
  }

  /** New season of an existing competition; idempotent on (sport, external_id, season_year). */
  createCompetitionSeason(
    previous: DsCompetition,
    season: { seasonYear: number; seasonStart: Date; seasonEnd: Date },
  ): Promise<DsCompetition> {
    const key = { sport_id: previous.sport_id, external_id: previous.external_id, season_year: season.seasonYear };
    return this.prisma.dsCompetition.upsert({
      where:  { sport_id_external_id_season_year: key },
      update: {},
      create: {
        ...key,
        name:            previous.name,
        country:         previous.country,
        logo_url:        previous.logo_url,
        is_active:       previous.is_active,
        is_live_tracked: previous.is_live_tracked,
        season_start:    season.seasonStart,
        season_end:      season.seasonEnd,
      },
    });
  }

  extendSeasonEnd(competitionId: string, newEnd: Date): Promise<DsCompetition> {
    return this.prisma.dsCompetition.update({
      where: { id: competitionId },
      data: { season_end: newEnd },
    });
  }

  // ─── Fixture ─────────────────────────────────────────────────────────────────

  findFixtureByExternalId(
    sportId: string,
    externalId: string,
  ): Promise<Pick<DsFixture, 'id' | 'status' | 'home_score' | 'away_score' | 'home_logo' | 'away_logo' | 'scheduled_at' | 'kickoff_confirmed' | 'matchday' | 'round'> | null> {
    return this.prisma.dsFixture.findFirst({
      where:  { sport_id: sportId, external_id: externalId },
      select: {
        id: true, status: true, home_score: true, away_score: true, home_logo: true, away_logo: true,
        scheduled_at: true, kickoff_confirmed: true, matchday: true, round: true,
      },
    });
  }

  updateFixtureSchedule(id: string, data: UpdateFixtureScheduleData): Promise<DsFixture> {
    return this.prisma.dsFixture.update({ where: { id }, data });
  }

  /** Oldest kick-off of a fixture still SCHEDULED or LIVE before `before`, or null. */
  async findOldestOpenFixtureDate(competitionId: string, before: Date): Promise<Date | null> {
    const fixture = await this.prisma.dsFixture.findFirst({
      where:   { competition_id: competitionId, status: { in: ['SCHEDULED', 'LIVE'] }, scheduled_at: { lt: before } },
      orderBy: { scheduled_at: 'asc' },
      select:  { scheduled_at: true },
    });
    return fixture?.scheduled_at ?? null;
  }

  updateFixtureOdds(
    sportId: string,
    externalId: string,
    odds: { home: number; draw: number | null; away: number },
  ): Promise<void> {
    return this.prisma.dsFixture.updateMany({
      where: { sport_id: sportId, external_id: externalId },
      data:  { odds_home: odds.home, odds_draw: odds.draw ?? null, odds_away: odds.away },
    }).then(() => undefined);
  }

  updateFixtureLogos(id: string, homeLogo: string, awayLogo: string | null): Promise<void> {
    return this.prisma.dsFixture.update({
      where:  { id },
      data:   { home_logo: homeLogo, away_logo: awayLogo },
      select: { id: true },
    }).then(() => undefined);
  }

  findFixtureByIdWithSport(id: string): Promise<FixtureWithSport | null> {
    return this.prisma.dsFixture.findUnique({
      where:   { id },
      include: { sport: true },
    });
  }

  createFixture(data: CreateFixtureData): Promise<DsFixture> {
    const { sport_id, competition_id, ...rest } = data;
    return this.prisma.dsFixture.create({
      data: {
        ...rest,
        sport:       { connect: { id: sport_id } },
        competition: { connect: { id: competition_id } },
      },
    });
  }

  updateFixtureStatus(id: string, data: UpdateFixtureStatusData): Promise<DsFixture> {
    return this.prisma.dsFixture.update({ where: { id }, data });
  }

  /**
   * Direct upsert — bypasses the state machine.
   * Used by CatchUpService on startup to force-write status & score
   * for fixtures missed during a service outage.
   */
  upsertFixtureStatusDirect(
    sportId: string,
    externalId: string,
    competitionId: string,
    data: {
      homeName: string;
      awayName: string;
      homeLogo?: string | null;
      awayLogo?: string | null;
      scheduledAt: Date;
      status: FixtureStatus;
      homeScore: number | null;
      awayScore: number | null;
      matchday: number | null;
      round: string | null;
    },
  ): Promise<DsFixture> {
    return this.prisma.dsFixture.upsert({
      where: { sport_id_external_id: { sport_id: sportId, external_id: externalId } },
      update: {
        status:     data.status,
        home_score: data.homeScore,
        away_score: data.awayScore,
      },
      create: {
        sport_id:       sportId,
        competition_id: competitionId,
        external_id:    externalId,
        home_name:      data.homeName,
        away_name:      data.awayName,
        home_logo:      data.homeLogo ?? null,
        away_logo:      data.awayLogo ?? null,
        scheduled_at:   data.scheduledAt,
        status:         data.status,
        home_score:     data.homeScore,
        away_score:     data.awayScore,
        matchday:       data.matchday,
        round:          data.round,
      },
    });
  }

  countFixturesForPeriod(sportId: string, from: Date, to: Date): Promise<number> {
    return this.prisma.dsFixture.count({
      where: { sport_id: sportId, scheduled_at: { gte: from, lte: to } },
    });
  }

  findStaleFixtures(
    sportId: string,
    watermark: Date,
    cutoff: Date,
  ): Promise<Pick<DsFixture, 'scheduled_at'>[]> {
    return this.prisma.dsFixture.findMany({
      where: {
        status:       { in: ['SCHEDULED', 'LIVE'] },
        scheduled_at: { gte: watermark, lt: cutoff },
        sport_id:     sportId,
        competition:  { is_live_tracked: true },
      },
      select: { scheduled_at: true },
    });
  }

  findZombieFixtures(
    sportId: string,
    dayStart: Date,
    dayEnd: Date,
  ): Promise<Pick<DsFixture, 'id' | 'external_id'>[]> {
    return this.prisma.dsFixture.findMany({
      where: {
        status:       { in: ['SCHEDULED', 'LIVE'] },
        sport_id:     sportId,
        scheduled_at: { gte: dayStart, lte: dayEnd },
      },
      select: { id: true, external_id: true },
    });
  }

  /**
   * Finds all SCHEDULED/LIVE fixtures older than `before`, ignoring the watermark.
   * Used to close fixtures that fell below the watermark before crossing the zombie threshold.
   */
  findOrphanZombies(
    sportId: string,
    before: Date,
  ): Promise<Pick<DsFixture, 'id' | 'external_id'>[]> {
    return this.prisma.dsFixture.findMany({
      where: {
        sport_id:     sportId,
        status:       { in: ['SCHEDULED', 'LIVE'] },
        scheduled_at: { lt: before },
      },
      select: { id: true, external_id: true },
    });
  }
}
