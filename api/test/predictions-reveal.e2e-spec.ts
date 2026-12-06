/**
 * US-117 — Pronostics des membres d'une ligue : masqués avant le coup d'envoi, révélés ensuite.
 *
 * Infrastructure : PostgreSQL éphémère (TestContainers, Docker requis), schéma appliqué par `prisma db push`.
 * Horloge : seule `Date` est simulée, pour placer « maintenant » par rapport au coup d'envoi.
 * Runner : pnpm exec jest -c api/jest.e2e.config.ts
 */
import { execSync } from 'child_process';
import { randomUUID } from 'crypto';
import { NotFoundException } from '@nestjs/common';
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { PrismaService } from '../src/prisma/prisma.service';
import { PredictionsService } from '../src/modules/predictions/application/predictions.service';

let container: StartedPostgreSqlContainer;
let prisma: PrismaService;
let service: PredictionsService;

const KICKOFF = new Date('2026-12-20T20:00:00Z');
const HOUR = 3_600_000;

const ids = {
  sport: randomUUID(),
  competition: randomUUID(),
  match: randomUUID(),
  L1: randomUUID(),
  L2: randomUUID(),
  L3: randomUUID(),
  A: randomUUID(),
  B: randomUUID(),
  C: randomUUID(),
  E: randomUUID(),
  F: randomUUID(),
  X: randomUUID(),
  Y: randomUUID(),
  Z: randomUUID(),
};

const MEMBER_KEYS = ['avatarUrl', 'breakdown', 'displayName', 'isMe', 'pointsEarned', 'pointsLive', 'prediction', 'revealed', 'userId'];

function setNow(at: Date) {
  jest.useFakeTimers({
    doNotFake: [
      'hrtime', 'nextTick', 'performance', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame',
      'requestIdleCallback', 'cancelIdleCallback', 'setImmediate', 'clearImmediate', 'setInterval',
      'clearInterval', 'setTimeout', 'clearTimeout',
    ],
  });
  jest.setSystemTime(at.getTime());
}

async function predict(user: string, home: number, away: number, extra: Record<string, unknown> = {}) {
  await prisma.predictions.create({
    data: { user_id: user, fixture_id: ids.match, prediction: { homeScore: home, awayScore: away }, ...extra } as never,
  });
}

async function seedPredictions() {
  await predict(ids.A, 2, 1);
  // B porte des points et un détail : le masquage ne doit pas reposer sur des valeurs nulles par nature.
  await predict(ids.B, 1, 0, { points_earned: 10, points_live: 7, breakdown: [{ ruleKey: 'EXACT_SCORE', label: 'Score exact', points: 10, satisfied: true }] });
  await predict(ids.C, 3, 3);
  await predict(ids.F, 0, 2);
  await predict(ids.X, 4, 0);
  await predict(ids.Z, 5, 5);
  await predict(ids.Y, 1, 1, { league_id: ids.L3 });
}

const forA = () => service.getLeaguesForFixture(ids.A, ids.match);

function member(result: Awaited<ReturnType<typeof forA>>, league: string, user: string) {
  return result.leagues.find((l) => l.leagueId === league)?.members.find((m) => m.userId === user);
}

const MASKED = { prediction: null, pointsEarned: null, pointsLive: null, breakdown: null, revealed: false, isMe: false };

beforeAll(async () => {
  container = await new PostgreSqlContainer('postgres:16-alpine').start();
  process.env.DATABASE_URL = container.getConnectionUri();
  execSync('pnpm exec prisma db push --schema=api/prisma/schema.prisma --skip-generate --accept-data-loss', {
    env: process.env,
    stdio: 'ignore',
  });
  prisma = new PrismaService();
  await prisma.$connect();
  service = new PredictionsService(null as never, null as never, prisma);

  await prisma.dsSport.create({ data: { id: ids.sport, slug: 'FOOTBALL' } as never });
  await prisma.dsCompetition.create({ data: { id: ids.competition, sport_id: ids.sport, external_id: 'PL', name: 'PL' } as never });
  await prisma.dsFixture.create({
    data: { id: ids.match, sport_id: ids.sport, competition_id: ids.competition, external_id: 'm1', home_name: 'A', away_name: 'B', scheduled_at: KICKOFF } as never,
  });
  for (const [key, id] of Object.entries(ids).filter(([k]) => k.length === 1)) {
    await prisma.users.create({ data: { id, email: `${key}@example.com`, username: key } as never });
  }
  const leagues: [string, string, string[]][] = [
    [ids.L1, 'Ligue Un', [ids.A, ids.B, ids.C, ids.E]],
    [ids.L2, 'Ligue Deux', [ids.A, ids.C, ids.F]],
    [ids.L3, 'Ligue Trois', [ids.X, ids.Y]],
  ];
  for (const [id, name, members] of leagues) {
    await prisma.leagues.create({ data: { id, name, creator_id: members[0] } as never });
    await prisma.league_members.createMany({ data: members.map((user_id) => ({ id: randomUUID(), league_id: id, user_id })) as never });
    await prisma.league_competitions.create({ data: { league_id: id, competition_id: ids.competition } });
  }
}, 180_000);

afterAll(async () => {
  jest.useRealTimers();
  await prisma?.$disconnect();
  await container?.stop();
});

beforeEach(async () => {
  jest.useRealTimers();
  await prisma.predictions.deleteMany();
  await prisma.dsFixture.update({ where: { id: ids.match }, data: { scheduled_at: KICKOFF } });
  await seedPredictions();
});

describe('avant le coup d\'envoi', () => {
  beforeEach(() => setNow(new Date(KICKOFF.getTime() - HOUR)));

  it('TA-1 : renvoie les ligues de l\'appelant et son propre pronostic', async () => {
    const result = await forA();
    expect(result.leagues.map((l) => l.leagueId).sort()).toEqual([ids.L1, ids.L2].sort());
    expect(member(result, ids.L1, ids.A)).toMatchObject({ isMe: true, revealed: true, prediction: { homeScore: 2, awayScore: 1 } });
  });

  it('TA-2 : masque score, points et détail des autres membres, même renseignés en base', async () => {
    const result = await forA();
    expect(member(result, ids.L1, ids.B)).toMatchObject(MASKED);
    expect(member(result, ids.L1, ids.C)).toMatchObject(MASKED);
    expect(member(result, ids.L2, ids.F)).toMatchObject(MASKED);
  });

  it('TA-3 : masque encore une milliseconde avant le coup d\'envoi', async () => {
    setNow(new Date(KICKOFF.getTime() - 1));
    const result = await forA();
    expect(member(result, ids.L1, ids.B)).toMatchObject(MASKED);
    expect(member(result, ids.L2, ids.F)).toMatchObject(MASKED);
  });

  it('TA-4 : un membre sans pronostic est indiscernable d\'un membre masqué', async () => {
    await prisma.predictions.deleteMany({ where: { user_id: ids.A } });
    const result = await forA();
    expect(member(result, ids.L1, ids.A)).toMatchObject({ isMe: true, prediction: null });
    const visibleState = (user: string) => {
      const m = member(result, ids.L1, user);
      return m && { prediction: m.prediction, pointsEarned: m.pointsEarned, pointsLive: m.pointsLive, breakdown: m.breakdown, revealed: m.revealed, isMe: m.isMe };
    };
    expect(visibleState(ids.E)).toEqual(visibleState(ids.B));
  });

  it('TA-5 : la réponse sérialisée ne contient que les clés du contrat et aucun score d\'autrui', async () => {
    const result = await forA();
    for (const league of result.leagues) {
      for (const m of league.members) expect(Object.keys(m).sort()).toEqual(MEMBER_KEYS);
    }
    const json = JSON.stringify(result);
    expect(json).not.toContain('"homeScore":1,"awayScore":0');
    expect(json).not.toContain('"homeScore":3');
    expect(json).not.toContain('"homeScore":0,"awayScore":2');
    expect(json).not.toContain('Score exact');
  });
});

describe('à partir du coup d\'envoi', () => {
  it('TA-6 : révèle tous les pronostics à l\'instant exact du coup d\'envoi', async () => {
    setNow(KICKOFF);
    const result = await forA();
    for (const league of result.leagues) for (const m of league.members) expect(m.revealed).toBe(true);
    expect(member(result, ids.L1, ids.B)?.prediction).toEqual({ homeScore: 1, awayScore: 0 });
    expect(member(result, ids.L1, ids.C)?.prediction).toEqual({ homeScore: 3, awayScore: 3 });
    expect(member(result, ids.L2, ids.F)?.prediction).toEqual({ homeScore: 0, awayScore: 2 });
  });

  it('TA-7 : en direct, affiche les points provisoires et pas de points définitifs', async () => {
    await prisma.predictions.updateMany({ where: { fixture_id: ids.match }, data: { points_earned: null, points_live: 4 } });
    setNow(new Date(KICKOFF.getTime() + HOUR / 2));
    const result = await forA();
    expect(member(result, ids.L1, ids.C)).toMatchObject({ prediction: { homeScore: 3, awayScore: 3 }, pointsLive: 4, pointsEarned: null });
  });

  it('TA-8 : match noté, points et détail visibles, membres triés par points', async () => {
    const detail = [{ ruleKey: 'RESULT', label: 'Bon résultat', points: 30, satisfied: true }];
    await prisma.predictions.updateMany({ where: { user_id: ids.A }, data: { points_earned: 30, breakdown: detail } });
    const detailB = [{ ruleKey: 'EXACT_SCORE', label: 'Score exact', points: 55, satisfied: true }];
    await prisma.predictions.updateMany({ where: { user_id: ids.B }, data: { points_earned: 55, breakdown: detailB } });
    await prisma.predictions.updateMany({ where: { user_id: ids.C }, data: { points_earned: 0 } });
    setNow(new Date(KICKOFF.getTime() + 3 * HOUR));
    const result = await forA();
    expect(result.leagues.find((l) => l.leagueId === ids.L1)?.members.map((m) => m.userId)).toEqual([ids.B, ids.A, ids.C, ids.E]);
    expect(member(result, ids.L1, ids.A)).toMatchObject({ pointsEarned: 30, breakdown: detail });
    expect(member(result, ids.L1, ids.B)).toMatchObject({ pointsEarned: 55, breakdown: detailB });
  });

  it('TA-9 : un membre sans pronostic est marqué révélé, sans pronostic', async () => {
    setNow(new Date(KICKOFF.getTime() + HOUR));
    const result = await forA();
    expect(member(result, ids.L1, ids.E)).toMatchObject({ prediction: null, revealed: true });
  });

  it('TA-10 : un match reporté à une date future redevient masqué', async () => {
    await prisma.dsFixture.update({ where: { id: ids.match }, data: { scheduled_at: new Date(KICKOFF.getTime() + 48 * HOUR) } });
    setNow(new Date(KICKOFF.getTime() + HOUR));
    const result = await forA();
    expect(member(result, ids.L1, ids.B)).toMatchObject(MASKED);
  });
});

describe('périmètre des membres', () => {
  beforeEach(() => setNow(new Date(KICKOFF.getTime() + HOUR)));

  it('TA-11 : jamais les pronostics d\'une ligue dont l\'appelant n\'est pas membre', async () => {
    const result = await forA();
    expect(result.leagues.map((l) => l.leagueId)).not.toContain(ids.L3);
    const everyone = result.leagues.flatMap((l) => l.members.map((m) => m.userId));
    for (const outsider of [ids.X, ids.Y, ids.Z]) expect(everyone).not.toContain(outsider);
    const json = JSON.stringify(result);
    expect(json).not.toContain('"homeScore":4,"awayScore":0');
    expect(json).not.toContain('"homeScore":5,"awayScore":5');
  });

  it('TA-12 : un membre de deux ligues apparaît dans chacune avec le même pronostic', async () => {
    const result = await forA();
    expect(member(result, ids.L1, ids.C)?.prediction).toEqual({ homeScore: 3, awayScore: 3 });
    expect(member(result, ids.L2, ids.C)?.prediction).toEqual({ homeScore: 3, awayScore: 3 });
    expect(member(result, ids.L1, ids.F)).toBeUndefined();
    expect(member(result, ids.L2, ids.B)).toBeUndefined();
  });

  it('TA-13 : le pronostic d\'un membre lié à une autre ligue n\'apparaît pas', async () => {
    await prisma.league_members.create({ data: { id: randomUUID(), league_id: ids.L3, user_id: ids.B } as never });
    await predict(ids.B, 9, 9, { league_id: ids.L3 });
    try {
      const result = await forA();
      expect(member(result, ids.L1, ids.B)?.prediction).toEqual({ homeScore: 1, awayScore: 0 });
      expect(JSON.stringify(result)).not.toContain('"homeScore":9');
    } finally {
      await prisma.league_members.deleteMany({ where: { league_id: ids.L3, user_id: ids.B } });
    }
  });

  it('TA-14 : un joueur sans ligue reçoit une liste vide', async () => {
    await expect(service.getLeaguesForFixture(ids.Z, ids.match)).resolves.toEqual({ leagues: [] });
  });

  it('TA-16 : un match inconnu est introuvable', async () => {
    await expect(service.getLeaguesForFixture(ids.A, randomUUID())).rejects.toBeInstanceOf(NotFoundException);
  });
});
