/**
 * US-008 — Pipeline scoring v2 : BASE × multiplier − penalty → SCORED
 *
 * Infrastructure : AppModule complet, vraie DB de test (DATABASE_URL_TEST)
 * Runner : pnpm test (depuis api/)
 *
 * Ce test valide la séquence complète :
 *   fixture FINISHED → POST /api/events/:id/score
 *   → prediction.scoring_status = 'SCORED'
 *   → points_earned = max(floor, round(points_base × multiplier) − penalty)
 *   → breakdown [{ruleKey, label, points, satisfied}] cohérent
 */
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { randomUUID } from 'crypto';

let app: INestApplication;
let prisma: PrismaService;
let adminToken: string;

// ─── IDs fixes pour faciliter le debug ────────────────────────────────────────

const SPORT_ID   = randomUUID();
const COMP_ID    = randomUUID();
const FIXTURE_ID = randomUUID();
const USER_ID    = randomUUID();

// ─── Setup ────────────────────────────────────────────────────────────────────

beforeAll(async () => {
  const module: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  app = module.createNestApplication();
  app.setGlobalPrefix('api');
  await app.init();

  prisma = app.get(PrismaService);

  // Récupérer le token SUPERADMIN (créé par bootstrap)
  const res = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({ email: process.env.SUPERADMIN_EMAIL, password: process.env.SUPERADMIN_PASSWORD });
  adminToken = res.body.accessToken;
}, 60_000);

afterAll(async () => {
  await app.close();
});

beforeEach(async () => {
  // Nettoyer dans l'ordre FK
  await prisma.$executeRaw`DELETE FROM public.predictions`;
  await prisma.$executeRaw`DELETE FROM public.rankings`;
  await prisma.$executeRaw`DELETE FROM ds.ds_fixture_scores`;
  await prisma.$executeRaw`DELETE FROM ds.ds_fixtures WHERE id = ${FIXTURE_ID}::uuid`;
  await prisma.$executeRaw`DELETE FROM ds.ds_competitions WHERE id = ${COMP_ID}::uuid`;
  await prisma.$executeRaw`DELETE FROM ds.ds_sports WHERE id = ${SPORT_ID}::uuid`;
  await prisma.$executeRaw`DELETE FROM public.users WHERE id = ${USER_ID}::uuid`;
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function seedFootballFixture(homeScore: number, awayScore: number, htHome?: number, htAway?: number) {
  await prisma.$executeRaw`
    INSERT INTO ds.ds_sports (id, name, slug, created_at, updated_at)
    VALUES (${SPORT_ID}::uuid, 'Football', 'football', NOW(), NOW())
    ON CONFLICT DO NOTHING
  `;
  await prisma.$executeRaw`
    INSERT INTO ds.ds_competitions (id, sport_id, external_id, name, country, season_start, season_end, created_at, updated_at)
    VALUES (${COMP_ID}::uuid, ${SPORT_ID}::uuid, 'ext-001', 'Test League', 'FR', NOW(), NOW() + INTERVAL '1 year', NOW(), NOW())
    ON CONFLICT DO NOTHING
  `;
  await prisma.$executeRaw`
    INSERT INTO ds.ds_fixtures (id, sport_id, competition_id, external_id, home_name, away_name, scheduled_at, status, home_score, away_score, enriched_at, created_at, updated_at)
    VALUES (
      ${FIXTURE_ID}::uuid, ${SPORT_ID}::uuid, ${COMP_ID}::uuid,
      'ext-fix-001', 'PSG', 'Lyon',
      NOW() - INTERVAL '2 hours', 'FINISHED',
      ${homeScore}, ${awayScore},
      NOW() - INTERVAL '1 hour', NOW(), NOW()
    )
  `;
  if (htHome !== undefined && htAway !== undefined) {
    await prisma.$executeRaw`
      INSERT INTO ds.ds_fixture_scores (id, fixture_id, period, home_score, away_score)
      VALUES (${randomUUID()}::uuid, ${FIXTURE_ID}::uuid, 'HT', ${htHome}, ${htAway})
      ON CONFLICT (fixture_id, period) DO UPDATE SET home_score = EXCLUDED.home_score, away_score = EXCLUDED.away_score
    `;
  }
}

async function seedUser() {
  await prisma.$executeRaw`
    INSERT INTO public.users (id, email, username, password_hash, first_name, last_name, date_of_birth, role, xp, level, created_at, updated_at)
    VALUES (${USER_ID}::uuid, 'scorer_test@test.com', 'scorer_test', '$2b$10$hash', 'Test', 'User', '1990-01-01', 'USER', 0, 1, NOW(), NOW())
  `;
}

async function createPrediction(
  predictionData: Record<string, any>,
  oddsMultiplier = 1.0,
) {
  const id = randomUUID();
  await prisma.predictions.create({
    data: {
      id,
      user_id: USER_ID,
      fixture_id: FIXTURE_ID,
      prediction: predictionData,
      odds_multiplier: oddsMultiplier,
      submitted_at: new Date(),
    },
  });
  return id;
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('POST /api/events/:id/score — pipeline scoring complet', () => {

  it('sets scoring_status=SCORED and computes points_earned after triggering scoring', async () => {
    await seedUser();
    await seedFootballFixture(2, 1); // PSG 2-1 Lyon
    const predId = await createPrediction({ homeScore: 2, awayScore: 1 }, 1.3); // exact score

    const res = await request(app.getHttpServer())
      .post(`/api/events/${FIXTURE_ID}/score`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.predictionsScored).toBe(1);

    const scored = await prisma.predictions.findUnique({ where: { id: predId } });
    expect(scored?.scoring_status).toBe('SCORED');
    expect(scored?.points_earned).toBeGreaterThan(0);
  });

  it('calculates points_base = sum of satisfied BASE rules (correct_winner + exact_score)', async () => {
    await seedUser();
    await seedFootballFixture(2, 1);
    // Prono exact → correct_winner (30 pts) + exact_score (50 pts) → points_base = 80
    const predId = await createPrediction({ homeScore: 2, awayScore: 1 }, 1.0);

    await request(app.getHttpServer())
      .post(`/api/events/${FIXTURE_ID}/score`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const scored = await prisma.predictions.findUnique({ where: { id: predId } });
    expect(scored?.points_base).toBe(80); // 30 + 50
    expect(scored?.points_earned).toBe(80); // ×1.0 multiplier, no penalty
  });

  it('applies odds_multiplier snapshot: points_earned = round(points_base × multiplier)', async () => {
    await seedUser();
    await seedFootballFixture(2, 1);
    // Prono correct winner only (away incorrect) + multiplier ×1.6
    const predId = await createPrediction({ homeScore: 3, awayScore: 1 }, 1.6);
    // correct_winner (30) but not exact_score → points_base = 30
    // points_earned = round(30 × 1.6) = 48

    await request(app.getHttpServer())
      .post(`/api/events/${FIXTURE_ID}/score`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const scored = await prisma.predictions.findUnique({ where: { id: predId } });
    expect(scored?.points_base).toBe(30);
    expect(scored?.points_earned).toBe(48);
  });

  it('deducts PENALTY when score is exactly inverted (penalty_exact_opposite = −15)', async () => {
    await seedUser();
    await seedFootballFixture(2, 0);
    // pred 0-2 is the exact inverse of 2-0
    const predId = await createPrediction({ homeScore: 0, awayScore: 2 }, 1.0);

    await request(app.getHttpServer())
      .post(`/api/events/${FIXTURE_ID}/score`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const scored = await prisma.predictions.findUnique({ where: { id: predId } });
    expect(scored?.points_penalty).toBeGreaterThan(0);
    expect((scored?.breakdown as any[])?.some((b: any) => b.ruleKey === 'penalty_exact_opposite' && b.satisfied)).toBe(true);
  });

  it('floors points_earned at 0 when penalties exceed BASE points', async () => {
    await seedUser();
    await seedFootballFixture(5, 0);
    // pred 0-5 (inverse) → penalty_exact_opposite (−15) AND penalty_wrong_5_goals (−10)
    // correct_winner=0, exact_score=0 → points_base=0 → floor(−25) = 0
    const predId = await createPrediction({ homeScore: 0, awayScore: 5 }, 1.0);

    await request(app.getHttpServer())
      .post(`/api/events/${FIXTURE_ID}/score`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const scored = await prisma.predictions.findUnique({ where: { id: predId } });
    expect(scored?.points_earned).toBe(0);
  });

  it('produces breakdown as array [{ruleKey, label, points, satisfied}] for each evaluated rule', async () => {
    await seedUser();
    await seedFootballFixture(1, 0);
    const predId = await createPrediction({ homeScore: 1, awayScore: 0 }, 1.0);

    await request(app.getHttpServer())
      .post(`/api/events/${FIXTURE_ID}/score`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const scored = await prisma.predictions.findUnique({ where: { id: predId } });
    const breakdown = scored?.breakdown as any[];

    expect(Array.isArray(breakdown)).toBe(true);
    expect(breakdown.length).toBeGreaterThan(0);
    expect(breakdown[0]).toMatchObject({
      ruleKey: expect.any(String),
      label: expect.any(String),
      points: expect.any(Number),
      satisfied: expect.any(Boolean),
    });
  });

  it('applies league_rule override: if league sets correct_winner to 45 pts, prediction earns 45', async () => {
    // TODO: create a league, league_member, league_rule override for correct_winner
    // Then create prediction with league_id
    // Trigger scoring
    // Assert points_base includes 45 for correct_winner instead of default 30
    expect(true).toBe(false); // TDD rouge
  });

  it('scores 0 points for a completely wrong prediction (wrong winner, wrong score)', async () => {
    await seedUser();
    await seedFootballFixture(3, 0);
    // pred: away wins 1-2 → wrong winner, not exact score, no exact goal diff
    const predId = await createPrediction({ homeScore: 1, awayScore: 2 }, 1.0);

    await request(app.getHttpServer())
      .post(`/api/events/${FIXTURE_ID}/score`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const scored = await prisma.predictions.findUnique({ where: { id: predId } });
    expect(scored?.points_earned).toBe(0);
  });

  it('returns 404 when fixture does not exist', async () => {
    await request(app.getHttpServer())
      .post(`/api/events/${randomUUID()}/score`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);
  });

  it('returns 401 without auth token', async () => {
    await request(app.getHttpServer())
      .post(`/api/events/${FIXTURE_ID}/score`)
      .expect(401);
  });

  it('scores multiple predictions for the same fixture independently', async () => {
    await seedUser();
    await seedFootballFixture(2, 1);

    const user2Id = randomUUID();
    await prisma.$executeRaw`
      INSERT INTO public.users (id, email, username, password_hash, first_name, last_name, date_of_birth, role, xp, level, created_at, updated_at)
      VALUES (${user2Id}::uuid, 'scorer_test2@test.com', 'scorer_test2', '$2b$10$hash', 'Test2', 'User2', '1990-01-01', 'USER', 0, 1, NOW(), NOW())
    `;

    const pred1 = await createPrediction({ homeScore: 2, awayScore: 1 }, 1.0); // exact score
    await prisma.predictions.create({
      data: {
        id: randomUUID(),
        user_id: user2Id,
        fixture_id: FIXTURE_ID,
        prediction: { homeScore: 0, awayScore: 1 },
        odds_multiplier: 1.0,
        submitted_at: new Date(),
      },
    });

    const res = await request(app.getHttpServer())
      .post(`/api/events/${FIXTURE_ID}/score`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.predictionsScored).toBe(2);

    const scored1 = await prisma.predictions.findUnique({ where: { id: pred1 } });
    expect(scored1?.points_earned).toBeGreaterThan(0); // exact score → points
  });
});

// ─── POST /api/predictions — snapshot odds at submission ─────────────────────

describe('POST /api/predictions — stockage odds_multiplier à la soumission', () => {
  it('stores submitted_at, odds_home, odds_away, odds_draw and computes odds_multiplier', async () => {
    // TODO: implementation required
    expect(true).toBe(false);
  });

  it('computes ×1.6 multiplier when predicted home win with odds 2.50', async () => {
    expect(true).toBe(false);
  });

  it('computes ×1.4 multiplier when draw is predicted (multiplier_draw rule)', async () => {
    expect(true).toBe(false);
  });

  it('computes ×1.0 multiplier when no odds provided', async () => {
    expect(true).toBe(false);
  });
});
