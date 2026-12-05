/**
 * BUG-034 — Horaires mis à jour à chaque synchronisation, matchs ouverts anciens rattrapés au démarrage.
 * PostgreSQL éphémère (TestContainers, Docker requis), fournisseur et machine à états mockés.
 */
import { execSync } from 'child_process';
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { FdMatch } from '../footballdata/football-data.types';
import { PrismaService } from '../shared/prisma/prisma.service';
import { CatchUpService } from './catch-up.service';
import { FixtureUpsertService } from './fixture-upsert.service';
import { FixtureRepository } from './repositories/fixture.repository';
import { SyncLogRepository } from './repositories/sync-log.repository';

const DAY_MS = 86_400_000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY_MS);
const dateStr = (d: Date) => d.toISOString().slice(0, 10);

function makeMatch(overrides: Partial<FdMatch> = {}): FdMatch {
  return {
    id: 558508,
    utcDate: '2026-12-05T19:45:00Z',
    status: 'TIMED',
    matchday: 14,
    stage: 'REGULAR_SEASON',
    group: null,
    lastUpdated: '2026-12-01T00:00:00Z',
    homeTeam: { id: 1, name: 'SSC Napoli', shortName: 'Napoli', tla: 'NAP', crest: '' },
    awayTeam: { id: 2, name: 'US Lecce', shortName: 'Lecce', tla: 'LEC', crest: '' },
    score: { winner: null, duration: 'REGULAR', fullTime: { home: null, away: null }, halfTime: { home: null, away: null } },
    competition: { id: 2019, name: 'Serie A', code: 'SA', emblem: '' },
    season: { id: 1, startDate: '2026-08-23', endDate: '2027-05-30', currentMatchday: 14, winner: null },
    minute: null,
    injuryTime: null,
    ...overrides,
  };
}

let container: StartedPostgreSqlContainer;
let prisma: PrismaService;
let repo: FixtureRepository;
let syncLog: SyncLogRepository;
let sportId: string;
let competitionId: string;
const stateMachine = { transition: jest.fn(), updateLiveHash: jest.fn() };
const fd = { getMatches: jest.fn() };
let upsert: FixtureUpsertService;
let catchUp: CatchUpService;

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
  syncLog = new SyncLogRepository(prisma);
  upsert = new FixtureUpsertService(repo, stateMachine as any);
  catchUp = new CatchUpService(fd as any, repo, syncLog, upsert);
}, 120_000);

afterAll(async () => {
  await prisma?.$disconnect();
  await container?.stop();
});

beforeEach(async () => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
  await prisma.$executeRawUnsafe('TRUNCATE ds.ds_sync_logs, ds.ds_fixtures, ds.ds_competitions, ds.ds_sports CASCADE');
  sportId = (await repo.upsertSport('FOOTBALL')).id;
  competitionId = (
    await prisma.dsCompetition.create({
      data: {
        sport_id: sportId, external_id: 'SA', season_year: 2026, name: 'Serie A', country: 'Italy',
        is_active: true, is_live_tracked: true,
      },
    })
  ).id;
});

const createFixture = (externalId: string, scheduledAt: Date, status: 'SCHEDULED' | 'FINISHED' = 'SCHEDULED') =>
  repo.createFixture({
    sport_id: sportId, competition_id: competitionId, external_id: externalId,
    home_name: 'SSC Napoli', away_name: 'US Lecce', scheduled_at: scheduledAt, status,
    home_score: null, away_score: null, matchday: 14, round: 'REGULAR_SEASON',
  });

const fixture = (externalId: string) =>
  prisma.dsFixture.findFirstOrThrow({ where: { sport_id: sportId, external_id: externalId } });

describe('upsertFixture — horaire', () => {
  it("met à jour l'heure, la journée et la phase d'un match à venir", async () => {
    await createFixture('558508', new Date('2026-12-06T17:30:00Z'));

    await upsert.upsertFixture('FOOTBALL', makeMatch({ matchday: 15, stage: 'LEAGUE_STAGE' }));

    const f = await fixture('558508');
    expect(f.scheduled_at.toISOString()).toBe('2026-12-05T19:45:00.000Z');
    expect(f.matchday).toBe(15);
    expect(f.round).toBe('LEAGUE_STAGE');
  });

  it("met à jour l'heure d'un match terminé", async () => {
    await createFixture('558508', new Date('2026-12-06T17:30:00Z'), 'FINISHED');

    await upsert.upsertFixture('FOOTBALL', makeMatch({ status: 'FINISHED' }));

    expect((await fixture('558508')).scheduled_at.toISOString()).toBe('2026-12-05T19:45:00.000Z');
  });

  it("confirme l'horaire quand le fournisseur passe de SCHEDULED à TIMED (US-113)", async () => {
    await upsert.upsertFixture('FOOTBALL', makeMatch({ status: 'SCHEDULED', utcDate: '2027-01-17T00:00:00Z' }));
    expect((await fixture('558508')).kickoff_confirmed).toBe(false);

    await upsert.upsertFixture('FOOTBALL', makeMatch({ status: 'TIMED', utcDate: '2027-01-16T19:45:00Z' }));

    const f = await fixture('558508');
    expect(f.kickoff_confirmed).toBe(true);
    expect(f.scheduled_at.toISOString()).toBe('2027-01-16T19:45:00.000Z');
  });

  it("ne réécrit pas un match dont l'horaire n'a pas changé", async () => {
    await repo.createFixture({
      sport_id: sportId, competition_id: competitionId, external_id: '558508',
      home_name: 'SSC Napoli', away_name: 'US Lecce', scheduled_at: new Date('2026-12-05T19:45:00Z'),
      kickoff_confirmed: true, status: 'SCHEDULED', home_score: null, away_score: null, matchday: 14,
      round: 'REGULAR_SEASON',
    });
    const update = jest.spyOn(repo, 'updateFixtureSchedule');

    await upsert.upsertFixture('FOOTBALL', makeMatch());

    expect(update).not.toHaveBeenCalled();
  });
});

describe('catch-up — matchs ouverts anciens', () => {
  it('redemande depuis le plus ancien match passé encore ouvert, marge comprise, et le clôt par la machine à états', async () => {
    const lastTo = daysAgo(3);
    await syncLog.createLog({ type: 'UPDATE_SEED', competition_id: competitionId, from_date: daysAgo(10), to_date: lastTo, competitions: 1, fixtures: 0 });
    // Placeholder kick-off one day after the real one (Sunday placeholder, played on Saturday).
    const old = await createFixture('550001', daysAgo(100));
    fd.getMatches.mockResolvedValue([
      makeMatch({ id: 550001, utcDate: daysAgo(101).toISOString(), status: 'FINISHED', score: { winner: 'HOME_TEAM', duration: 'REGULAR', fullTime: { home: 2, away: 0 }, halfTime: { home: 1, away: 0 } } }),
    ]);

    await catchUp.run();

    expect(fd.getMatches).toHaveBeenCalledWith('SA', dateStr(daysAgo(107)), dateStr(new Date()));
    expect(stateMachine.transition).toHaveBeenCalledWith(old.id, 'FINISHED', expect.anything());
  });

  it('garde la plage du dernier rattrapage sans match ouvert plus ancien', async () => {
    const lastTo = daysAgo(3);
    await syncLog.createLog({ type: 'UPDATE_SEED', competition_id: competitionId, from_date: daysAgo(10), to_date: lastTo, competitions: 1, fixtures: 0 });
    await createFixture('550002', daysAgo(100), 'FINISHED');
    await createFixture('550003', daysAgo(1));
    fd.getMatches.mockResolvedValue([]);

    await catchUp.run();

    expect(fd.getMatches).toHaveBeenCalledWith('SA', dateStr(lastTo), dateStr(new Date()));
  });
});
