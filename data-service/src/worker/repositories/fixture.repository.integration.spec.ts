import { PrismaService } from '../../shared/prisma/prisma.service';
import { FixtureRepository } from './fixture.repository';

// Uses the local dev DB (Docker socket not accessible from Node.js in this env).
// Swap beforeAll/afterAll to TestContainers when Docker socket is available.
const TEST_DB_URL = 'postgresql://postgres:postgres@localhost:5432/pronoapp?schema=ds';

async function truncateAll(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe('TRUNCATE ds.ds_fixtures CASCADE');
  await prisma.$executeRawUnsafe('TRUNCATE ds.ds_competitions CASCADE');
  await prisma.$executeRawUnsafe('TRUNCATE ds.ds_sports CASCADE');
}

// ─── Suite ───────────────────────────────────────────────────────────────────

describe('FixtureRepository (integration)', () => {
  let prisma: PrismaService;
  let repo: FixtureRepository;

  // ── Setup / Teardown ──────────────────────────────────────────────────────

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
  });

  // ── Sport ─────────────────────────────────────────────────────────────────

  describe('upsertSport', () => {
    it('creates a sport on first call', async () => {
      const sport = await repo.upsertSport('FOOTBALL');
      expect(sport.slug).toBe('FOOTBALL');
      expect(sport.id).toBeTruthy();
    });

    it('is idempotent — same id on second call', async () => {
      const first  = await repo.upsertSport('FOOTBALL');
      const second = await repo.upsertSport('FOOTBALL');
      expect(first.id).toBe(second.id);
    });
  });

  describe('updateSportWatermark', () => {
    it('stores and retrieves watermark', async () => {
      const sport = await repo.upsertSport('FOOTBALL');
      const mark  = new Date('2026-03-01T00:00:00Z');

      await repo.updateSportWatermark(sport.id, mark);

      const found = await repo.findSportBySlug('FOOTBALL');
      expect(found!.stale_watermark!.toISOString()).toBe(mark.toISOString());
    });
  });

  // ── Fixture ───────────────────────────────────────────────────────────────

  describe('findStaleFixtures', () => {
    it('returns SCHEDULED fixtures between watermark and cutoff', async () => {
      const sport = await repo.upsertSport('FOOTBALL');
      const comp  = await repo.upsertCompetition(sport.id, 'league-1', 2026, 'Ligue 1', 'France');

      // Make competition live-tracked
      await prisma.dsCompetition.update({
        where: { id: comp.id },
        data:  { is_live_tracked: true },
      });

      const scheduledAt = new Date('2026-03-10T15:00:00Z');
      await repo.createFixture({
        sport_id:       sport.id,
        competition_id: comp.id,
        external_id:    'fix-1',
        home_name:      'PSG',
        away_name:      'Lyon',
        scheduled_at:   scheduledAt,
        status:         'SCHEDULED',
        home_score:     null,
        away_score:     null,
        matchday:       null,
        round:          null,
      });

      const watermark = new Date('2026-03-01T00:00:00Z');
      const cutoff    = new Date('2026-03-15T00:00:00Z');
      const stale     = await repo.findStaleFixtures(sport.id, watermark, cutoff);

      expect(stale).toHaveLength(1);
      expect(stale[0].scheduled_at.toISOString()).toBe(scheduledAt.toISOString());
    });

    it('excludes fixture outside the [watermark, cutoff[ window', async () => {
      const sport = await repo.upsertSport('FOOTBALL');
      const comp  = await repo.upsertCompetition(sport.id, 'league-1', 2026, 'Ligue 1', 'France');
      await prisma.dsCompetition.update({ where: { id: comp.id }, data: { is_live_tracked: true } });

      await repo.createFixture({
        sport_id: sport.id, competition_id: comp.id, external_id: 'fix-old',
        home_name: 'A', away_name: 'B',
        scheduled_at: new Date('2026-02-01T00:00:00Z'), // before watermark
        status: 'SCHEDULED', home_score: null, away_score: null, matchday: null, round: null,
      });

      const stale = await repo.findStaleFixtures(
        sport.id,
        new Date('2026-03-01T00:00:00Z'),
        new Date('2026-03-15T00:00:00Z'),
      );

      expect(stale).toHaveLength(0);
    });

    it('excludes competitions that are not live-tracked', async () => {
      const sport = await repo.upsertSport('FOOTBALL');
      const comp  = await repo.upsertCompetition(sport.id, 'league-2', 2026, 'Non-tracked', 'France');
      // is_live_tracked defaults to false — no update needed

      await repo.createFixture({
        sport_id: sport.id, competition_id: comp.id, external_id: 'fix-nt',
        home_name: 'A', away_name: 'B',
        scheduled_at: new Date('2026-03-10T00:00:00Z'),
        status: 'SCHEDULED', home_score: null, away_score: null, matchday: null, round: null,
      });

      const stale = await repo.findStaleFixtures(
        sport.id,
        new Date('2026-03-01T00:00:00Z'),
        new Date('2026-03-15T00:00:00Z'),
      );

      expect(stale).toHaveLength(0);
    });

    it('excludes FINISHED fixtures', async () => {
      const sport = await repo.upsertSport('FOOTBALL');
      const comp  = await repo.upsertCompetition(sport.id, 'league-1', 2026, 'L1', 'France');
      await prisma.dsCompetition.update({ where: { id: comp.id }, data: { is_live_tracked: true } });

      await repo.createFixture({
        sport_id: sport.id, competition_id: comp.id, external_id: 'fix-fin',
        home_name: 'A', away_name: 'B',
        scheduled_at: new Date('2026-03-10T00:00:00Z'),
        status: 'FINISHED', home_score: 1, away_score: 0, matchday: null, round: null,
      });

      const stale = await repo.findStaleFixtures(
        sport.id,
        new Date('2026-03-01T00:00:00Z'),
        new Date('2026-03-15T00:00:00Z'),
      );

      expect(stale).toHaveLength(0);
    });
  });

  describe('findZombieFixtures', () => {
    it('returns SCHEDULED and LIVE fixtures within the day range', async () => {
      const sport = await repo.upsertSport('BASKETBALL');
      const comp  = await repo.upsertCompetition(sport.id, 'nba', 2026, 'NBA', 'USA');
      await prisma.dsCompetition.update({ where: { id: comp.id }, data: { is_live_tracked: true } });

      for (const [id, status] of [['fix-1', 'SCHEDULED'], ['fix-2', 'LIVE']] as const) {
        await repo.createFixture({
          sport_id: sport.id, competition_id: comp.id, external_id: id,
          home_name: 'Lakers', away_name: 'Celtics',
          scheduled_at: new Date('2026-03-10T20:00:00Z'),
          status, home_score: null, away_score: null, matchday: null, round: null,
        });
      }

      const zombies = await repo.findZombieFixtures(
        sport.id,
        new Date('2026-03-10T00:00:00Z'),
        new Date('2026-03-10T23:59:59Z'),
      );

      expect(zombies).toHaveLength(2);
      expect(zombies.map((z) => z.external_id).sort()).toEqual(['fix-1', 'fix-2']);
    });
  });

  describe('countFixturesForPeriod', () => {
    it('counts only fixtures in the given period', async () => {
      const sport = await repo.upsertSport('TENNIS');
      const comp  = await repo.upsertCompetition(sport.id, 'wimbledon', 2026, 'Wimbledon', 'UK');

      await repo.createFixture({
        sport_id: sport.id, competition_id: comp.id, external_id: 'match-1',
        home_name: 'Djokovic', away_name: 'Federer',
        scheduled_at: new Date('2026-03-21T14:00:00Z'),
        status: 'SCHEDULED', home_score: null, away_score: null, matchday: null, round: null,
      });

      await repo.createFixture({
        sport_id: sport.id, competition_id: comp.id, external_id: 'match-2',
        home_name: 'Nadal', away_name: 'Murray',
        scheduled_at: new Date('2026-03-25T14:00:00Z'), // outside window
        status: 'SCHEDULED', home_score: null, away_score: null, matchday: null, round: null,
      });

      const count = await repo.countFixturesForPeriod(
        sport.id,
        new Date('2026-03-21T00:00:00Z'),
        new Date('2026-03-21T23:59:59Z'),
      );

      expect(count).toBe(1);
    });
  });
});
