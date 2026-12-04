/**
 * BUG-030 — Verrou des règles d'une ligue : requête de comptage sur une base réelle.
 *
 * Infrastructure : PostgreSQL éphémère (TestContainers, Docker requis), schéma appliqué par `prisma db push`.
 * Runner : pnpm exec jest -c api/jest.e2e.config.ts
 */
import { execSync } from 'child_process';
import { randomUUID } from 'crypto';
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { PrismaService } from '../src/prisma/prisma.service';
import { PredictionPrismaRepository } from '../src/modules/predictions/infrastructure/prediction.prisma.repository';

let container: StartedPostgreSqlContainer;
let prisma: PrismaService;
let repo: PredictionPrismaRepository;

const LEAGUE_CREATED = new Date('2026-12-01T10:00:00Z');
const ids = {
  sport: randomUUID(),
  ligue: randomUUID(),
  autre: randomUUID(),
  matchLigue: randomUUID(),
  matchAutre: randomUUID(),
  createur: randomUUID(),
  membre: randomUUID(),
  externe: randomUUID(),
  league: randomUUID(),
};

beforeAll(async () => {
  container = await new PostgreSqlContainer('postgres:16-alpine').start();
  process.env.DATABASE_URL = container.getConnectionUri();
  execSync('pnpm exec prisma db push --schema=api/prisma/schema.prisma --skip-generate --accept-data-loss', {
    env: process.env,
    stdio: 'ignore',
  });
  prisma = new PrismaService();
  await prisma.$connect();
  repo = new PredictionPrismaRepository(prisma);

  await prisma.dsSport.create({ data: { id: ids.sport, slug: 'FOOTBALL' } as never });
  for (const [id, ext] of [[ids.ligue, 'PD'], [ids.autre, 'SA']]) {
    await prisma.dsCompetition.create({ data: { id, sport_id: ids.sport, external_id: ext, name: ext } as never });
  }
  for (const [id, competition] of [[ids.matchLigue, ids.ligue], [ids.matchAutre, ids.autre]]) {
    await prisma.dsFixture.create({
      data: { id, sport_id: ids.sport, competition_id: competition, external_id: id.slice(0, 8), home_name: 'A', away_name: 'B', scheduled_at: new Date('2026-12-20T20:00:00Z') } as never,
    });
  }
  for (const [id, name] of [[ids.createur, 'createur'], [ids.membre, 'membre'], [ids.externe, 'externe']]) {
    await prisma.users.create({ data: { id, email: `${name}@example.com`, username: name } as never });
  }
  await prisma.leagues.create({ data: { id: ids.league, name: 'Ligue', creator_id: ids.createur, created_at: LEAGUE_CREATED } as never });
  await prisma.league_members.createMany({
    data: [
      { id: randomUUID(), league_id: ids.league, user_id: ids.createur, role: 'ADMIN' },
      { id: randomUUID(), league_id: ids.league, user_id: ids.membre },
    ] as never,
  });
  await prisma.league_competitions.create({ data: { league_id: ids.league, competition_id: ids.ligue } });
}, 180_000);

afterAll(async () => {
  await prisma?.$disconnect();
  await container?.stop();
});

beforeEach(async () => {
  await prisma.predictions.deleteMany();
});

// updated_at est posé par Prisma (@updatedAt) : on le fixe en SQL pour simuler un pronostic ancien.
async function predict(userId: string, fixtureId: string, at?: Date) {
  const p = await prisma.predictions.create({ data: { user_id: userId, fixture_id: fixtureId, prediction: { homeScore: 1, awayScore: 0 } } });
  if (at) await prisma.$executeRaw`UPDATE public.predictions SET updated_at = ${at}, created_at = ${at} WHERE id = ${p.id}::uuid`;
}

const count = () => repo.countLeaguePredictionsSince(ids.league, LEAGUE_CREATED);

describe('countLeaguePredictionsSince', () => {
  it('compte un pronostic global d\'un membre sur une compétition de la ligue', async () => {
    await predict(ids.membre, ids.matchLigue);
    expect(await count()).toBe(1);
  });

  it('ignore une compétition hors ligue', async () => {
    await predict(ids.membre, ids.matchAutre);
    expect(await count()).toBe(0);
  });

  it('ignore un joueur qui n\'est pas membre', async () => {
    await predict(ids.externe, ids.matchLigue);
    expect(await count()).toBe(0);
  });

  it('ignore un pronostic antérieur à la ligue et non modifié depuis', async () => {
    await predict(ids.createur, ids.matchLigue, new Date('2026-11-20T10:00:00Z'));
    expect(await count()).toBe(0);
  });
});
