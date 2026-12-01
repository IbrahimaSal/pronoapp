/**
 * US-078 — Bascule automatique de saison : création idempotente + backfill (provider et backfill mockés).
 * PostgreSQL éphémère (TestContainers, Docker requis), schéma appliqué par les migrations du data-service.
 */
import { execSync } from 'child_process';
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { PrismaService } from '../shared/prisma/prisma.service';
import { FixtureRepository } from './repositories/fixture.repository';
import { SeasonRolloverService } from './season-rollover.service';

const competition = (code: string, startDate: string, endDate: string) => ({
  id: 1, code, name: `Provider ${code}`, type: 'LEAGUE', emblem: '', lastUpdated: '',
  area: { id: 1, name: 'Provider area', code: 'X', flag: null },
  currentSeason: { id: 1, startDate, endDate, currentMatchday: 1, winner: null },
  seasons: [],
});

let container: StartedPostgreSqlContainer;
let prisma: PrismaService;
let repo: FixtureRepository;
let sportId: string;
const fd = { getCompetition: jest.fn() };
const backfill = { backfillSingle: jest.fn().mockResolvedValue({ competition: '', fetched: 380 }) };
let service: SeasonRolloverService;

beforeAll(async () => {
  container = await new PostgreSqlContainer('postgres:16-alpine').start();
  const url = `${container.getConnectionUri()}?schema=ds`;
  execSync('pnpm exec prisma migrate deploy --schema=data-service/prisma/schema.prisma', {
    env: { ...process.env, DIRECT_URL: url },
    stdio: 'ignore',
  });
  prisma = new PrismaService({ datasources: { db: { url } } });
  await prisma.$connect();
  repo = new FixtureRepository(prisma);
  service = new SeasonRolloverService(fd as any, repo, backfill as any);
}, 120_000);

afterAll(async () => {
  await prisma?.$disconnect();
  await container?.stop();
});

beforeEach(async () => {
  jest.clearAllMocks();
  await prisma.$executeRawUnsafe('TRUNCATE ds.ds_competitions, ds.ds_sports CASCADE');
  sportId = (await repo.upsertSport('FOOTBALL')).id;
  await prisma.dsCompetition.create({
    data: {
      sport_id: sportId, external_id: 'PD', season_year: 2025, name: 'Primera Division', country: 'Spain',
      logo_url: 'https://crests.football-data.org/PD.png', is_active: true, is_live_tracked: true,
      season_start: new Date('2025-08-15T00:00:00Z'), season_end: new Date('2026-05-24T23:59:59Z'),
    },
  });
});

const seasons = (externalId: string) =>
  prisma.dsCompetition.findMany({ where: { external_id: externalId }, orderBy: { season_year: 'asc' } });

it('creates the new season from the previous one and loads its calendar', async () => {
  fd.getCompetition.mockResolvedValue(competition('PD', '2026-08-14', '2027-05-30'));

  const result = await service.run();

  const [previous, created] = await seasons('PD');
  expect(created).toMatchObject({
    season_year: 2026, name: 'Primera Division', country: 'Spain', logo_url: previous.logo_url,
    is_active: true, is_live_tracked: true,
  });
  expect(created.season_start?.toISOString()).toBe('2026-08-14T00:00:00.000Z');
  expect(created.season_end?.toISOString()).toBe('2027-05-30T23:59:59.000Z');
  expect(backfill.backfillSingle).toHaveBeenCalledWith('FOOTBALL', 'PD', 2026);
  expect(result).toEqual([{ externalId: 'PD', seasonYear: 2026 }]);
});

it('creates nothing on a second run (idempotent)', async () => {
  fd.getCompetition.mockResolvedValue(competition('PD', '2026-08-14', '2027-05-30'));
  await service.run();
  backfill.backfillSingle.mockClear();

  const result = await service.run();

  expect(await seasons('PD')).toHaveLength(2);
  expect(backfill.backfillSingle).not.toHaveBeenCalled();
  expect(result).toEqual([]);
});

it('leaves a competition untouched when the provider season is the one in DB', async () => {
  fd.getCompetition.mockResolvedValue(competition('PD', '2025-08-15', '2026-05-24'));

  await service.run();

  expect(await seasons('PD')).toHaveLength(1);
  expect(backfill.backfillSingle).not.toHaveBeenCalled();
});

it('calls the provider once per tracked competition, not once per season', async () => {
  await prisma.dsCompetition.create({
    data: { sport_id: sportId, external_id: 'PD', season_year: 2024, name: 'Primera Division', is_active: true },
  });
  fd.getCompetition.mockResolvedValue(competition('PD', '2025-08-15', '2026-05-24'));

  await service.run();

  expect(fd.getCompetition).toHaveBeenCalledTimes(1);
});

it('in dry-run, reports the season it would create without writing anything', async () => {
  fd.getCompetition.mockResolvedValue(competition('PD', '2026-08-14', '2027-05-30'));

  const result = await service.run({ dryRun: true });

  expect(result).toEqual([{ externalId: 'PD', seasonYear: 2026 }]);
  expect(await seasons('PD')).toHaveLength(1);
  expect(backfill.backfillSingle).not.toHaveBeenCalled();
});

it('keeps going when the provider fails for one competition', async () => {
  await prisma.dsCompetition.create({
    data: { sport_id: sportId, external_id: 'SA', season_year: 2025, name: 'Serie A', is_active: true },
  });
  fd.getCompetition.mockImplementation(async (code: string) => {
    if (code === 'PD') throw new Error('429');
    return competition('SA', '2026-08-23', '2027-05-30');
  });

  const result = await service.run();

  expect(result).toEqual([{ externalId: 'SA', seasonYear: 2026 }]);
});
