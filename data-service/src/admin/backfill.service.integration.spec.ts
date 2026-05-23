import { Logger } from '@nestjs/common';
import { PrismaService } from '../shared/prisma/prisma.service';
import { BackfillService } from './backfill.service';
import { FixtureRepository } from '../worker/repositories/fixture.repository';
import { FixtureUpsertService } from '../worker/fixture-upsert.service';
import { AdapterRegistry } from '../worker/adapters/adapter.registry';
import { FootballAdapter } from '../worker/adapters/football.adapter';
import { BasketballAdapter } from '../worker/adapters/basketball.adapter';
import { TennisAdapter } from '../worker/adapters/tennis.adapter';

// Local test DB — same instance as dev, isolated via truncate.
// Requires: postgresql://postgres:postgres@localhost:5432/pronoapp?schema=ds
const TEST_DB_URL = 'postgresql://postgres:postgres@localhost:5432/pronoapp?schema=ds';

const WATERMARK = new Date('2026-05-23T12:00:00Z');
const FIXTURE_DATE = '2026-05-22';

async function truncateAll(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe('TRUNCATE ds.ds_fixtures CASCADE');
  await prisma.$executeRawUnsafe('TRUNCATE ds.ds_competitions CASCADE');
  await prisma.$executeRawUnsafe('TRUNCATE ds.ds_sports CASCADE');
}

function makeRawTennis(overrides: Record<string, unknown> = {}) {
  return {
    event_key:          'RG-INTEG-001',
    event_date:         FIXTURE_DATE,
    event_time:         '10:00',
    event_home_team:    'A. Sinner',
    event_away_team:    'C. Alcaraz',
    event_status:       '',
    event_live:         '0',
    event_final_result: null,
    league_season:      '2026',
    league_key:         '2155',
    league_name:        'Roland Garros',
    country_name:       'France',
    ...overrides,
  };
}

describe('BackfillService — delete + re-add watermark (integration)', () => {
  let prisma: PrismaService;
  let repo: FixtureRepository;
  let service: BackfillService;
  let allSports: { getFixturesByLeague: jest.Mock; getFixtures: jest.Mock };
  let stateMachine: { transition: jest.Mock };

  beforeAll(async () => {
    prisma = new PrismaService({ datasources: { db: { url: TEST_DB_URL } } });
    await prisma.$connect();
    repo = new FixtureRepository(prisma);
  }, 30_000);

  afterAll(async () => {
    await truncateAll(prisma);
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await truncateAll(prisma);

    allSports    = { getFixturesByLeague: jest.fn(), getFixtures: jest.fn() };
    stateMachine = { transition: jest.fn().mockResolvedValue(undefined) };

    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});

    const adapters = new AdapterRegistry(
      new FootballAdapter(),
      new BasketballAdapter(),
      new TennisAdapter(),
    );

    const upsert = new FixtureUpsertService(repo, adapters, stateMachine as any);

    service = new BackfillService(
      prisma as any,
      allSports as any,
      upsert,
      repo,
      adapters,
    );
  });

  afterEach(() => jest.restoreAllMocks());

  it('lowers watermark and makes historical fixtures visible to stale-resolver after re-add', async () => {
    // 1. Seed: sport with watermark past the fixture date
    const sport = await repo.upsertSport('TENNIS');
    await repo.updateSportWatermark(sport.id, WATERMARK);
    const comp = await repo.upsertCompetition(sport.id, '2155', 'Roland Garros', 'France');
    await prisma.dsCompetition.update({ where: { id: comp.id }, data: { is_live_tracked: true } });

    // Confirm fixture is below the watermark window (stale-resolver wouldn't scan it)
    const fixtureDate = new Date(`${FIXTURE_DATE}T10:00:00Z`);
    const now = new Date();
    const beforeFixtures = await repo.findStaleFixtures(sport.id, WATERMARK, now);
    expect(beforeFixtures).toHaveLength(0);

    // 2. Re-add: backfill returns fixture with no score
    allSports.getFixturesByLeague.mockResolvedValue([makeRawTennis()]);
    await service.backfillSingle('TENNIS', '2155');

    // 3. Watermark must have been lowered below the fixture date
    const updatedSport = await repo.findSportBySlug('TENNIS');
    expect(updatedSport!.stale_watermark).not.toBeNull();
    expect(updatedSport!.stale_watermark!.getTime()).toBeLessThan(fixtureDate.getTime());

    // 4. Fixture exists as SCHEDULED (no score yet)
    const fixture = await prisma.dsFixture.findFirst({
      where: { external_id: 'RG-INTEG-001', sport_id: sport.id },
    });
    expect(fixture).not.toBeNull();
    expect(fixture!.status).toBe('SCHEDULED');
    expect(fixture!.home_score).toBeNull();

    // 5. Stale-resolver can now find the fixture (below-watermark problem solved)
    const afterFixtures = await repo.findStaleFixtures(
      sport.id,
      updatedSport!.stale_watermark!,
      now,
    );
    expect(afterFixtures.length).toBeGreaterThanOrEqual(1);
    const dates = afterFixtures.map(f => f.scheduled_at.toISOString().split('T')[0]);
    expect(dates).toContain(FIXTURE_DATE);
  });

  it('does not lower watermark when re-added fixtures are all after current watermark', async () => {
    const sport = await repo.upsertSport('TENNIS');
    await repo.updateSportWatermark(sport.id, new Date('2026-05-20T00:00:00Z'));
    const comp = await repo.upsertCompetition(sport.id, '2155', 'Roland Garros', 'France');
    await prisma.dsCompetition.update({ where: { id: comp.id }, data: { is_live_tracked: true } });

    // Fixtures dated after the watermark (May 22 > May 20 watermark)
    allSports.getFixturesByLeague.mockResolvedValue([makeRawTennis()]);
    await service.backfillSingle('TENNIS', '2155');

    const updatedSport = await repo.findSportBySlug('TENNIS');
    // Watermark must stay at May 20 (not lowered)
    expect(updatedSport!.stale_watermark!.toISOString()).toBe('2026-05-20T00:00:00.000Z');
  });
});
