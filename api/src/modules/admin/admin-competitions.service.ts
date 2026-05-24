import { Injectable, NotFoundException, ConflictException, BadRequestException, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { firstValueFrom } from 'rxjs';
import { PrismaService } from '../../prisma/prisma.service';

const SPORT_PATHS: Record<string, string> = {
  FOOTBALL: 'football',
  BASKETBALL: 'basketball',
  TENNIS: 'tennis',
};

const LEAGUE_NAME_OVERRIDES: Record<string, string> = {
  '2155': 'Roland Garros (ATP)',
  '2156': 'Roland Garros (WTA)',
  '1236': 'Australian Open (ATP)',
  '1237': 'Australian Open (WTA)',
  '2053': 'Wimbledon (ATP)',
  '1379': 'Wimbledon (WTA)',
  '1217': 'US Open (ATP)',
  '1218': 'US Open (WTA)',
};

const TENNIS_SCOPE_KEYS: Record<string, Set<string>> = {
  GRAND_SLAM: new Set([
    '1236', '1237', // Australian Open (ATP / WTA)
    '2155', '2156', // French Open
    '2053', '1379', // Wimbledon
    '1217', '1218', // US Open
  ]),
  MASTERS_1000: new Set([
    '1903', '1898', // Indian Wells
    '1928', '1255', // Miami
    '1970',         // Monte Carlo (ATP)
    '2004', '2003', // Madrid
    '2011', '2010', // Rome
    '1531', '2077', '2078', '1533', // Canada alternating
    '1210', '1209', // Cincinnati
    '1667',         // Shanghai (ATP)
    '1725',         // Paris Bercy (ATP)
  ]),
};

@Injectable()
export class AdminCompetitionsService {
  private readonly logger = new Logger(AdminCompetitionsService.name);
  private readonly allSportsBase = 'https://apiv2.allsportsapi.com';

  constructor(
    private readonly prisma: PrismaService,
    private readonly http: HttpService,
    private readonly config: ConfigService,
    @InjectQueue('backfill-single') private readonly backfillSingleQueue: Queue,
  ) {}

  private apiKey(): string {
    return this.config.get<string>('ALLSPORTS_API_KEY', '');
  }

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

  async search(sport: string, q?: string, quick = false, scope?: string) {
    const sportUpper = sport.toUpperCase();
    const path = SPORT_PATHS[sportUpper];
    if (!path) throw new ConflictException(`Sport inconnu : ${sport}`);

    const today = new Date().toISOString().split('T')[0];
    const oneYearLater = new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0];
    const year = new Date().getFullYear();
    const seasonFrom: Record<string, string> = {
      FOOTBALL:   `${year - 1}-08-01`,
      BASKETBALL: `${year - 1}-10-01`,
      TENNIS:     `${year}-01-01`,
    };
    const fixturesFrom = seasonFrom[sportUpper] ?? `${year - 1}-08-01`;

    let leagues: any[] = [];
    try {
      const res = await firstValueFrom(
        this.http.get(`${this.allSportsBase}/${path}/`, {
          params: { met: 'Leagues', APIkey: this.apiKey() },
          timeout: 15000,
        }),
      );
      leagues = Array.isArray(res.data?.result) ? res.data.result : [];
    } catch (e) {
      this.logger.warn(`AllSports Leagues fetch error: ${e.message}`);
    }

    const scopeUpper = scope?.toUpperCase();
    const whitelist = scopeUpper ? TENNIS_SCOPE_KEYS[scopeUpper] : undefined;

    if (whitelist) {
      leagues = leagues.filter((l: any) => whitelist.has(String(l.league_key)));
    } else if (q) {
      const lq = q.toLowerCase();
      leagues = leagues.filter(
        (l: any) =>
          l.league_name?.toLowerCase().includes(lq) ||
          l.country_name?.toLowerCase().includes(lq),
      );
    }

    if (!quick && !whitelist) {
      leagues = leagues.slice(0, 25);
    }

    const existingRows = await this.prisma.$queryRaw<{
      external_id: string;
      season_start: string | null;
      season_end: string | null;
      status: string;
    }[]>`
      SELECT
        c.external_id,
        to_char(MIN(f.scheduled_at), 'YYYY-MM-DD') AS season_start,
        to_char(MAX(f.scheduled_at), 'YYYY-MM-DD') AS season_end,
        CASE
          WHEN c.season_end IS NOT NULL AND c.season_end::date < CURRENT_DATE          THEN 'TERMINEE'
          WHEN c.season_start IS NOT NULL AND c.season_start::date > CURRENT_DATE      THEN 'A_VENIR'
          WHEN c.season_end IS NOT NULL                                                 THEN 'EN_COURS'
          WHEN COUNT(f.id) = 0                                                          THEN 'INCONNU'
          WHEN MIN(f.scheduled_at)::date > CURRENT_DATE                                THEN 'A_VENIR'
          WHEN MAX(f.scheduled_at)::date < CURRENT_DATE                                THEN 'TERMINEE'
          ELSE 'EN_COURS'
        END AS status
      FROM ds.ds_competitions c
      JOIN ds.ds_sports s ON s.id = c.sport_id
      LEFT JOIN ds.ds_fixtures f ON f.competition_id = c.id
      WHERE s.slug = ${sportUpper}::ds."SportType"
      GROUP BY c.external_id, c.season_start, c.season_end
    `;
    const existingSet = new Set(existingRows.map((r) => String(r.external_id)));
    const existingMap = new Map(existingRows.map((r) => [String(r.external_id), r]));

    const results = await Promise.all(
      leagues.map(async (league: any) => {
        const leagueId = String(league.league_key);
        const alreadyAdded = existingSet.has(leagueId);

        const base = {
          externalId: leagueId,
          name: LEAGUE_NAME_OVERRIDES[leagueId] ?? league.league_name,
          country: league.country_name,
          logoUrl: league.league_logo ?? null,
          sport: sportUpper,
        };

        if (alreadyAdded) {
          const e = existingMap.get(leagueId);
          return {
            ...base,
            status: 'DEJA_AJOUTEE' as const,
            seasonStart: e?.season_start ?? null,
            seasonEnd: e?.season_end ?? null,
          };
        }

        if (quick) {
          return { ...base, status: 'INCONNU' as const, seasonStart: null, seasonEnd: null };
        }

        let fixtures: any[] = [];
        try {
          const fr = await firstValueFrom(
            this.http.get(`${this.allSportsBase}/${path}/`, {
              params: {
                met: 'Fixtures',
                APIkey: this.apiKey(),
                leagueId,
                from: fixturesFrom,
                to: oneYearLater,
              },
              timeout: 10000,
            }),
          );
          fixtures = Array.isArray(fr.data?.result)
            ? fr.data.result.filter((r: any) => r?.event_key != null)
            : [];
        } catch {
          fixtures = [];
        }

        const dates = fixtures.map((f: any) => f.event_date).filter(Boolean).sort();
        const seasonStart = dates[0] ?? null;
        const seasonEnd = dates[dates.length - 1] ?? null;

        if (whitelist) {
          return { ...base, status: 'INCONNU' as const, seasonStart, seasonEnd };
        }

        if (fixtures.length === 0) return null;

        const hasPast = fixtures.some((f: any) => f.event_date && f.event_date < today);
        const hasFuture = fixtures.some((f: any) => f.event_date && f.event_date >= today);

        let status: 'EN_COURS' | 'A_VENIR' | 'TERMINEE';
        if (!hasPast && hasFuture) status = 'A_VENIR';
        else if (hasPast && hasFuture) status = 'EN_COURS';
        else status = 'TERMINEE';

        if (status === 'TERMINEE') return null;

        return { ...base, status, seasonStart, seasonEnd };
      }),
    );

    return results.filter(Boolean);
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
      DELETE FROM ds.ds_fixture_events WHERE fixture_id IN (
        SELECT id FROM ds.ds_fixtures WHERE competition_id = ${id}::uuid
      )
    `;
    await this.prisma.$executeRaw`
      DELETE FROM ds.ds_fixture_scores WHERE fixture_id IN (
        SELECT id FROM ds.ds_fixtures WHERE competition_id = ${id}::uuid
      )
    `;
    await this.prisma.$executeRaw`
      DELETE FROM ds.ds_fixture_stats WHERE fixture_id IN (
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
