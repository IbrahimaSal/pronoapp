import { Logger } from '@nestjs/common';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { StaleResolverConsumer } from './stale-resolver.consumer';
import { FixtureRepository } from '../repositories/fixture.repository';
import { FixtureUpsertService } from '../fixture-upsert.service';
import { FixtureStateMachine } from '../state-machine/fixture.state-machine';
import { AdapterRegistry } from '../adapters/adapter.registry';
import { FootballAdapter } from '../adapters/football.adapter';
import { BasketballAdapter } from '../adapters/basketball.adapter';
import { TennisAdapter } from '../adapters/tennis.adapter';

// Uses the local test DB (same instance as dev, isolated via truncate).
// Requires: postgresql://postgres:postgres@localhost:5432/pronoapp?schema=ds
const TEST_DB_URL = 'postgresql://postgres:postgres@localhost:5432/pronoapp?schema=ds';

async function truncateAll(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe('TRUNCATE ds.ds_fixtures CASCADE');
  await prisma.$executeRawUnsafe('TRUNCATE ds.ds_competitions CASCADE');
  await prisma.$executeRawUnsafe('TRUNCATE ds.ds_sports CASCADE');
}

describe('StaleResolverConsumer — zombie-close invariant (integration)', () => {
  let prisma: PrismaService;
  let repo: FixtureRepository;
  let consumer: StaleResolverConsumer;
  let allSports: { getFixtures: jest.Mock };
  let livescoreQueue: { add: jest.Mock };
  let redis: Record<string, jest.Mock>;
  let enrichmentQueue: { add: jest.Mock };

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

    allSports      = { getFixtures: jest.fn().mockResolvedValue([]) };
    livescoreQueue = { add: jest.fn().mockResolvedValue({}) };
    enrichmentQueue = { add: jest.fn().mockResolvedValue({}) };
    redis = {
      hset:    jest.fn().mockResolvedValue(1),
      del:     jest.fn().mockResolvedValue(1),
      incr:    jest.fn().mockResolvedValue(1),
      decr:    jest.fn().mockResolvedValue(0),
      publish: jest.fn().mockResolvedValue(0),
    };

    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => {});

    const adapters     = new AdapterRegistry(new FootballAdapter(), new BasketballAdapter(), new TennisAdapter());
    const stateMachine = new FixtureStateMachine(repo, redis as any, enrichmentQueue as any);
    const upsert       = new FixtureUpsertService(repo, adapters, stateMachine);

    consumer = new StaleResolverConsumer(repo, allSports as any, adapters, upsert, stateMachine, livescoreQueue as any);
  });

  afterEach(() => jest.restoreAllMocks());

  /**
   * The Auxerre-Lens pattern (BUG-004):
   * AllSports returns event_status="" and event_final_result="-" for postponed/cancelled matches.
   * The adapter maps "" → SCHEDULED, so the upsert pass leaves the fixture as SCHEDULED.
   * The zombie-close MUST then force-close it to FINISHED (not leave it in "À venir").
   */
  it('force-closes a SCHEDULED fixture whose date is >24h old when AllSports returns empty status', async () => {
    const scheduledAt = new Date(Date.now() - 2 * 24 * 3600_000); // 2 days ago

    const sport = await repo.upsertSport('FOOTBALL');
    const comp  = await repo.upsertCompetition(sport.id, '244', 'Ligue 1', 'France');
    await prisma.dsCompetition.update({ where: { id: comp.id }, data: { is_live_tracked: true } });

    await prisma.dsFixture.create({
      data: {
        sport_id:       sport.id,
        competition_id: comp.id,
        external_id:    'AUX-LENS-001',
        home_name:      'Auxerre',
        away_name:      'Lens',
        scheduled_at:   scheduledAt,
        status:         'SCHEDULED',
        home_score:     null,
        away_score:     null,
        matchday:       null,
        round:          null,
      },
    });

    // AllSports returns the fixture with empty status — the exact payload observed in production
    // for Auxerre vs Lens (postponed/cancelled but no clear signal from the API)
    allSports.getFixtures.mockResolvedValue([
      {
        event_key:          'AUX-LENS-001',
        event_date:         scheduledAt.toISOString().split('T')[0],
        event_time:         '20:45',
        event_home_team:    'Auxerre',
        event_away_team:    'Lens',
        event_status:       '',
        event_live:         '0',
        event_final_result: '-',
        event_live_result:  null,
        league_key:         '244',
        league_name:        'Ligue 1',
        league_season:      '2025/2026',
        country_name:       'France',
      },
    ]);

    await consumer.process({} as any);

    const fixture = await prisma.dsFixture.findFirst({
      where: { external_id: 'AUX-LENS-001', sport_id: sport.id },
    });
    expect(fixture).not.toBeNull();
    // Must be FINISHED — not SCHEDULED — after stale-resolver runs
    expect(fixture!.status).toBe('FINISHED');
  });

  /**
   * The watermark blind-spot (Zavatska-Bronzetti pattern):
   * AllSports returned empty status when the fixture first entered the stale window.
   * The watermark advanced past the fixture's date — findStaleFixtures can never see it again.
   * The orphan sweep must close it once it crosses the 24h zombie threshold.
   */
  it('closes an orphan zombie that fell below the watermark before crossing 24h', async () => {
    const scheduledAt = new Date(Date.now() - 2 * 24 * 3600_000); // 2 days ago

    const sport = await repo.upsertSport('TENNIS');
    // Watermark is set 1 day ago — above the fixture's date (2 days ago).
    // findStaleFixtures cannot see the fixture; the orphan sweep must catch it.
    await repo.updateSportWatermark(sport.id, new Date(Date.now() - 1 * 24 * 3600_000));
    const comp = await repo.upsertCompetition(sport.id, '2155', 'Roland Garros', 'France');
    await prisma.dsCompetition.update({ where: { id: comp.id }, data: { is_live_tracked: true } });

    await prisma.dsFixture.create({
      data: {
        sport_id:       sport.id,
        competition_id: comp.id,
        external_id:    'ZAV-BRON-001',
        home_name:      'K. Zavatska',
        away_name:      'L. Bronzetti',
        scheduled_at:   scheduledAt,
        status:         'SCHEDULED',
        home_score:     null,
        away_score:     null,
        matchday:       null,
        round:          null,
      },
    });

    // AllSports is irrelevant here — the fixture is below the watermark, the stale scan
    // will find nothing and make no API call. The orphan sweep is the only path.
    allSports.getFixtures.mockResolvedValue([]);

    await consumer.process({} as any);

    const fixture = await prisma.dsFixture.findFirst({
      where: { external_id: 'ZAV-BRON-001', sport_id: sport.id },
    });
    expect(fixture).not.toBeNull();
    expect(fixture!.status).toBe('FINISHED');
  });

  /**
   * Safety check: a stale fixture whose date is <24h old must NOT be zombie-closed.
   * It is stale (past the sport threshold) but not yet a zombie.
   */
  it('does not zombie-close a fixture whose date is <24h old', async () => {
    // 4 hours ago: past the football stale threshold (3h) but not past the zombie threshold (24h)
    const scheduledAt = new Date(Date.now() - 4 * 3600_000);

    const sport = await repo.upsertSport('FOOTBALL');
    const comp  = await repo.upsertCompetition(sport.id, '244', 'Ligue 1', 'France');
    await prisma.dsCompetition.update({ where: { id: comp.id }, data: { is_live_tracked: true } });

    await prisma.dsFixture.create({
      data: {
        sport_id:       sport.id,
        competition_id: comp.id,
        external_id:    'PSG-LYON-001',
        home_name:      'PSG',
        away_name:      'Lyon',
        scheduled_at:   scheduledAt,
        status:         'SCHEDULED',
        home_score:     null,
        away_score:     null,
        matchday:       null,
        round:          null,
      },
    });

    // AllSports returns nothing for this recent date
    allSports.getFixtures.mockResolvedValue([]);

    await consumer.process({} as any);

    const fixture = await prisma.dsFixture.findFirst({
      where: { external_id: 'PSG-LYON-001', sport_id: sport.id },
    });
    expect(fixture!.status).toBe('SCHEDULED');
  });
});
