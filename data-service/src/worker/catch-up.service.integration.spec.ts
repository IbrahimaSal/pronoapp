import { Logger } from '@nestjs/common';
import { PrismaService } from '../shared/prisma/prisma.service';
import { CatchUpService } from './catch-up.service';
import { FixtureRepository } from './repositories/fixture.repository';
import { SyncLogRepository } from './repositories/sync-log.repository';
import { FootballAdapter } from './adapters/football.adapter';
import { BasketballAdapter } from './adapters/basketball.adapter';
import { TennisAdapter } from './adapters/tennis.adapter';
import { AdapterRegistry } from './adapters/adapter.registry';

// Uses the local test DB (same instance as dev, isolated via truncate).
// Requires: postgresql://postgres:postgres@localhost:5432/pronoapp?schema=ds
const TEST_DB_URL = 'postgresql://postgres:postgres@localhost:5432/pronoapp?schema=ds';

async function truncateAll(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe('TRUNCATE ds.ds_sync_logs CASCADE');
  await prisma.$executeRawUnsafe('TRUNCATE ds.ds_fixtures CASCADE');
  await prisma.$executeRawUnsafe('TRUNCATE ds.ds_competitions CASCADE');
  await prisma.$executeRawUnsafe('TRUNCATE ds.ds_sports CASCADE');
}

function makeRaw(overrides: Record<string, unknown> = {}) {
  return {
    event_key:          '42',
    event_date:         '2026-03-01',
    event_time:         '15:00',
    event_home_team:    'Arsenal',
    event_away_team:    'Chelsea',
    event_status:       'Finished',
    event_live:         '0',
    event_final_result: '3 - 1',
    league_season:      '2025/2026',
    league_key:         '148',
    league_name:        'Premier League',
    country_name:       'England',
    ...overrides,
  };
}

// ─── Suite ────────────────────────────────────────────────────────────────────

describe('CatchUpService (integration)', () => {
  let prisma: PrismaService;
  let fixtureRepo: FixtureRepository;
  let syncLogRepo: SyncLogRepository;
  let service: CatchUpService;
  let allSports: { getFixtures: jest.Mock };
  let redis: { del: jest.Mock; decr: jest.Mock };

  beforeAll(async () => {
    prisma = new PrismaService({ datasources: { db: { url: TEST_DB_URL } } });
    await prisma.$connect();
    fixtureRepo = new FixtureRepository(prisma);
    syncLogRepo = new SyncLogRepository(prisma);
  }, 30_000);

  afterAll(async () => {
    await truncateAll(prisma);
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await truncateAll(prisma);

    allSports = { getFixtures: jest.fn().mockResolvedValue([]) };
    redis     = { del: jest.fn().mockResolvedValue(1), decr: jest.fn().mockResolvedValue(0) };

    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});

    const adapters = new AdapterRegistry(
      new FootballAdapter(),
      new BasketballAdapter(),
      new TennisAdapter(),
    );

    service = new CatchUpService(allSports as any, adapters, fixtureRepo, syncLogRepo, redis as any);
  });

  afterEach(() => jest.restoreAllMocks());

  // ── CA1 : recrée les fixtures avec bon statut et score ────────────────────

  it('recreates missing fixtures with correct status and score after 30-day gap', async () => {
    const sport = await fixtureRepo.upsertSport('FOOTBALL');
    await fixtureRepo.upsertCompetition(sport.id, '148', 'Premier League', 'England');

    await syncLogRepo.createLog({
      type: 'UPDATE_SEED', sport: 'FOOTBALL',
      from_date: new Date(Date.now() - 30 * 86400_000),
      to_date:   new Date(Date.now() - 30 * 86400_000),
      competitions: 0, fixtures: 0,
    });

    allSports.getFixtures
      .mockResolvedValueOnce([makeRaw({ event_key: '42', event_final_result: '3 - 1', event_status: 'Finished' })])
      .mockResolvedValue([]);

    await service.run();

    const fixture = await prisma.dsFixture.findFirst({ where: { external_id: '42', sport_id: sport.id } });

    expect(fixture).not.toBeNull();
    expect(fixture!.status).toBe('FINISHED');
    expect(fixture!.home_score).toBe(3);
    expect(fixture!.away_score).toBe(1);
    expect(fixture!.home_name).toBe('Arsenal');
    expect(fixture!.away_name).toBe('Chelsea');
  });

  // ── CA2 : idempotence ─────────────────────────────────────────────────────

  it('is idempotent — second run does not duplicate fixtures', async () => {
    const sport = await fixtureRepo.upsertSport('FOOTBALL');
    await fixtureRepo.upsertCompetition(sport.id, '148', 'Premier League', 'England');

    await syncLogRepo.createLog({
      type: 'UPDATE_SEED', sport: 'FOOTBALL',
      from_date: new Date(Date.now() - 30 * 86400_000),
      to_date:   new Date(Date.now() - 30 * 86400_000),
      competitions: 0, fixtures: 0,
    });

    allSports.getFixtures
      .mockResolvedValueOnce([makeRaw({ event_key: '42' })])
      .mockResolvedValue([]);

    await service.run();
    await service.run();

    const count = await prisma.dsFixture.count({ where: { sport_id: sport.id } });
    expect(count).toBe(1);
  });

  // ── CA3 : ferme une fixture LIVE bloquée et nettoie Redis ─────────────────

  it('closes a stale LIVE fixture and clears Redis keys', async () => {
    const sport = await fixtureRepo.upsertSport('FOOTBALL');
    const comp  = await fixtureRepo.upsertCompetition(sport.id, '148', 'Premier League', 'England');

    await prisma.dsFixture.create({
      data: {
        sport_id:       sport.id,
        competition_id: comp.id,
        external_id:    '99',
        home_name:      'Arsenal',
        away_name:      'Chelsea',
        scheduled_at:   new Date('2026-03-01T15:00:00Z'),
        status:         'LIVE',
        home_score:     null,
        away_score:     null,
      },
    });

    const stuck = await prisma.dsFixture.findFirst({ where: { external_id: '99' } });
    expect(stuck!.status).toBe('LIVE');

    await syncLogRepo.createLog({
      type: 'UPDATE_SEED', sport: 'FOOTBALL',
      from_date: new Date(Date.now() - 5 * 86400_000),
      to_date:   new Date(Date.now() - 5 * 86400_000),
      competitions: 0, fixtures: 0,
    });

    allSports.getFixtures
      .mockResolvedValueOnce([makeRaw({ event_key: '99', event_status: 'Finished', event_final_result: '2 - 0' })])
      .mockResolvedValue([]);

    await service.run();

    const closed = await prisma.dsFixture.findFirst({ where: { external_id: '99' } });
    expect(closed!.status).toBe('FINISHED');
    expect(redis.del).toHaveBeenCalledWith(`fixture:${stuck!.id}:live`);
    expect(redis.decr).toHaveBeenCalledWith('worker:live-count');
  });
});
