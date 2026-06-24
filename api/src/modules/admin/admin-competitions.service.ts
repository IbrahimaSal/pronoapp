import { Injectable, NotFoundException, ConflictException, BadRequestException, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AdminCompetitionsService {
  private readonly logger = new Logger(AdminCompetitionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue('backfill-single') private readonly backfillSingleQueue: Queue,
  ) {}

  async listActive() {
    const rows = await this.prisma.$queryRaw<any[]>`
      SELECT
        c.id,
        c.external_id                                              AS "externalId",
        c.name,
        c.country,
        c.logo_url                                                 AS "logoUrl",
        c.is_active                                                AS "isActive",
        c.is_live_tracked                                          AS "isLiveTracked",
        to_char(COALESCE(c.season_start, MIN(f.scheduled_at)), 'YYYY-MM-DD') AS "seasonStart",
        to_char(COALESCE(c.season_end,   MAX(f.scheduled_at)), 'YYYY-MM-DD') AS "seasonEnd",
        s.slug                                                     AS sport,
        COUNT(f.id)::int                                           AS "fixtureCount",
        CASE
          WHEN c.season_end IS NOT NULL AND c.season_end::date < CURRENT_DATE          THEN 'TERMINEE'
          WHEN c.season_start IS NOT NULL AND c.season_start::date > CURRENT_DATE      THEN 'A_VENIR'
          WHEN c.season_end IS NOT NULL                                                 THEN 'EN_COURS'
          WHEN COUNT(f.id) = 0                                                          THEN 'INCONNU'
          WHEN MIN(f.scheduled_at)::date > CURRENT_DATE                                THEN 'A_VENIR'
          WHEN MAX(f.scheduled_at)::date < CURRENT_DATE                                THEN 'TERMINEE'
          ELSE 'EN_COURS'
        END                                                        AS status
      FROM ds.ds_competitions c
      JOIN ds.ds_sports s ON s.id = c.sport_id
      LEFT JOIN ds.ds_fixtures f ON f.competition_id = c.id
      WHERE c.is_active = true
      GROUP BY c.id, s.slug
      ORDER BY s.slug, c.name
    `;
    return rows;
  }

  async search(_sport: string, _q?: string, _quick = false, _scope?: string) {
    this.logger.warn('search: no provider configured — returning empty (US-053)');
    return [];
  }

  async add(dto: {
    externalId: string;
    name: string;
    country?: string;
    sport: string;
    logoUrl?: string;
    seasonStart?: string;
    seasonEnd?: string;
  }) {
    const sportUpper = dto.sport.toUpperCase();
    if (sportUpper !== 'FOOTBALL') {
      throw new BadRequestException('Seul le sport football est supporté en V1');
    }

    const sport = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM ds.ds_sports WHERE slug = ${sportUpper}::ds."SportType"
    `;
    if (!sport.length) throw new ConflictException(`Sport inconnu : ${dto.sport}`);

    const existing = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM ds.ds_competitions
      WHERE sport_id = ${sport[0].id}::uuid AND external_id = ${dto.externalId}
    `;
    if (existing.length) throw new ConflictException('Cette compétition est déjà en base');

    const id = randomUUID();
    const seasonStart = dto.seasonStart ? new Date(dto.seasonStart + 'T00:00:00Z') : null;
    const seasonEnd = dto.seasonEnd ? new Date(dto.seasonEnd + 'T23:59:59Z') : null;

    await this.prisma.$executeRaw`
      INSERT INTO ds.ds_competitions
        (id, sport_id, external_id, name, country, logo_url, is_active, is_live_tracked, season_start, season_end)
      VALUES
        (${id}::uuid, ${sport[0].id}::uuid, ${dto.externalId}, ${dto.name},
         ${dto.country ?? null}, ${dto.logoUrl ?? null},
         true, true, ${seasonStart}, ${seasonEnd})
    `;

    await this.backfillSingleQueue.add(
      'backfill-single',
      { sport: sportUpper, externalId: dto.externalId },
      { attempts: 4, backoff: { type: 'exponential', delay: 1000 }, removeOnComplete: true, removeOnFail: 100 },
    );

    return { id, ...dto };
  }

  async remove(id: string) {
    const comp = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM ds.ds_competitions WHERE id = ${id}::uuid
    `;
    if (!comp.length) throw new NotFoundException('Compétition introuvable');

    await this.prisma.$executeRaw`
      DELETE FROM public.predictions
      WHERE fixture_id IN (
        SELECT id FROM ds.ds_fixtures WHERE competition_id = ${id}::uuid
      )
    `;
    await this.prisma.$executeRaw`
      DELETE FROM ds.ds_fixture_scores WHERE fixture_id IN (
        SELECT id FROM ds.ds_fixtures WHERE competition_id = ${id}::uuid
      )
    `;
    await this.prisma.$executeRaw`
      DELETE FROM ds.ds_fixtures WHERE competition_id = ${id}::uuid
    `;
    await this.prisma.$executeRaw`
      DELETE FROM public.league_competitions WHERE competition_id = ${id}::uuid
    `;
    await this.prisma.$executeRaw`
      DELETE FROM ds.ds_competitions WHERE id = ${id}::uuid
    `;
  }

  async patch(id: string, dto: { isLiveTracked?: boolean; seasonEnd?: string; name?: string }) {
    const comp = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM ds.ds_competitions WHERE id = ${id}::uuid
    `;
    if (!comp.length) throw new NotFoundException('Compétition introuvable');

    if (dto.isLiveTracked !== undefined) {
      await this.prisma.$executeRaw`
        UPDATE ds.ds_competitions SET is_live_tracked = ${dto.isLiveTracked} WHERE id = ${id}::uuid
      `;
    }
    if (dto.seasonEnd !== undefined) {
      const seasonEnd = dto.seasonEnd ? new Date(dto.seasonEnd) : null;
      await this.prisma.$executeRaw`
        UPDATE ds.ds_competitions SET season_end = ${seasonEnd} WHERE id = ${id}::uuid
      `;
    }
    if (dto.name !== undefined) {
      const trimmed = dto.name.trim();
      if (!trimmed) throw new BadRequestException('Le nom ne peut pas être vide');
      await this.prisma.$executeRaw`
        UPDATE ds.ds_competitions SET name = ${trimmed} WHERE id = ${id}::uuid
      `;
    }
  }

  async stats() {
    const [usersRow] = await this.prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(*) AS count FROM public.users
    `;
    const [compsRow] = await this.prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(*) AS count FROM ds.ds_competitions WHERE is_active = true
    `;
    return {
      usersCount: Number(usersRow.count),
      competitionsCount: Number(compsRow.count),
    };
  }
}

function randomUUID(): string {
  return require('crypto').randomUUID();
}
