/**
 * BUG-032 — Le seed rejoué au démarrage ne doit pas écraser les réglages du barème faits par le superadmin.
 *
 * Infrastructure : PostgreSQL éphémère (TestContainers, Docker requis), schéma appliqué par `prisma db push`.
 * Runner : pnpm exec jest -c api/jest.e2e.config.ts
 */
import { execSync } from 'child_process';
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { PrismaService } from '../src/prisma/prisma.service';
import { SeedService } from '../src/common/seed/seed.service';
import { SEED_SCORING_RULES } from '../src/common/seed/seed-scoring-rules';

let container: StartedPostgreSqlContainer;
let prisma: PrismaService;
let seed: SeedService;

beforeAll(async () => {
  container = await new PostgreSqlContainer('postgres:16-alpine').start();
  process.env.DATABASE_URL = container.getConnectionUri();
  execSync('pnpm exec prisma db push --schema=api/prisma/schema.prisma --skip-generate --accept-data-loss', {
    env: process.env,
    stdio: 'ignore',
  });
  prisma = new PrismaService();
  await prisma.$connect();
  seed = new SeedService(prisma);
  await seed.seed();
}, 180_000);

afterAll(async () => {
  await prisma?.$disconnect();
  await container?.stop();
});

const rule = (key: string) => prisma.scoring_rules.findUniqueOrThrow({ where: { key } });

describe('SeedService rejoué', () => {
  it('crée les règles avec les valeurs du code, désactivées comprises', async () => {
    expect(await prisma.scoring_rules.count()).toBe(SEED_SCORING_RULES.length);
    expect((await rule('football_over_2_5')).is_enabled).toBe(false);
    expect((await rule('football_exact_score')).is_enabled).toBe(true);
  });

  it('garde points par défaut, activation et règle par défaut modifiés par le superadmin', async () => {
    await prisma.scoring_rules.update({
      where: { key: 'football_exact_score' },
      data: { default_points: 77, is_enabled: false, is_default: false },
    });
    await prisma.scoring_rules.update({ where: { key: 'football_over_2_5' }, data: { is_enabled: true } });
    await seed.seed();
    const exact = await rule('football_exact_score');
    expect([exact.default_points, exact.is_enabled, exact.is_default]).toEqual([77, false, false]);
    expect((await rule('football_over_2_5')).is_enabled).toBe(true);
  });

  it('met à jour les champs techniques venant du code', async () => {
    await prisma.scoring_rules.update({ where: { key: 'football_exact_score' }, data: { label: 'Ancien libellé' } });
    await seed.seed();
    const code = SEED_SCORING_RULES.find((r) => r.key === 'football_exact_score')!;
    expect((await rule('football_exact_score')).label).toBe(code.label);
  });

  it('recrée une règle absente', async () => {
    await prisma.scoring_rules.delete({ where: { key: 'football_under_2_5' } });
    await seed.seed();
    expect((await rule('football_under_2_5')).is_enabled).toBe(false);
  });
});
