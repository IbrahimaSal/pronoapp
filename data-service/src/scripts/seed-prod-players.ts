/**
 * seed-prod-players.ts — Peuple la DB Neon avec des joueurs factices
 *
 * Ce que ça fait :
 *   - 5 joueurs (seed_alice … seed_emma) avec email @seed.pronoapp.test
 *   - Ajoutés à la league "Coupe du monde 2026" en prod
 *   - Pronos sur TOUS les matchs FINISHED + SCHEDULED + LIVE
 *   - Idempotent : relancer ne crée pas de doublons
 *
 * Rollback : pnpm data-service:seed-prod-players:rollback
 *
 * Usage :
 *   DATABASE_URL=<neon_url> pnpm data-service:seed-prod-players
 */

import { PrismaClient } from '@prisma/client-ds';

// DATABASE_URL doit être fourni via l'environnement (pas de dotenv local)
if (!process.env.DATABASE_URL) {
  console.error('❌ DATABASE_URL manquant. Lance avec : DATABASE_URL=<neon_url> pnpm data-service:seed-prod-players');
  process.exit(1);
}

const prisma = new PrismaClient();

const SEED_EMAIL_DOMAIN = '@seed.pronoapp.test';
const LEAGUE_NAME = 'Coupe du monde 2026';

const PLAYERS = [
  { username: 'thomas',  firstName: 'Thomas',  lastName: 'Dupont',  dob: '1995-03-12', avatarBg: 'b6e3f4' },
  { username: 'lucas',   firstName: 'Lucas',   lastName: 'Martin',  dob: '1992-07-24', avatarBg: 'c0aede' },
  { username: 'antoine', firstName: 'Antoine', lastName: 'Silva',   dob: '1998-11-05', avatarBg: 'd1d4f9' },
  { username: 'maxime',  firstName: 'Maxime',  lastName: 'Leroy',   dob: '1996-01-30', avatarBg: 'ffd5dc' },
  { username: 'hugo',    firstName: 'Hugo',    lastName: 'Petit',   dob: '2000-09-15', avatarBg: 'ffdfbf' },
];

// alice=domicile, bob=nul, carlos=extérieur, diana=score exact, emma=inverse
function buildPrediction(
  playerIdx: number,
  homeScore: number | null,
  awayScore: number | null,
): { homeScore: number; awayScore: number } {
  const h = homeScore ?? 1;
  const a = awayScore ?? 1;
  switch (playerIdx) {
    case 0: return { homeScore: Math.max(h, 1), awayScore: Math.max(0, a - 1) };
    case 1: return { homeScore: 1, awayScore: 1 };
    case 2: return { homeScore: Math.max(0, h - 1), awayScore: Math.max(a, 1) };
    case 3: return { homeScore: h, awayScore: a };
    case 4: return { homeScore: a, awayScore: h };
    default: return { homeScore: 1, awayScore: 0 };
  }
}

async function main() {
  console.log(`🌱 Seed joueurs de test → Neon (${LEAGUE_NAME})\n`);

  // 1. Trouver la league
  const leagues = await prisma.$queryRaw<{ id: string; name: string; member_count: number }[]>`
    SELECT l.id, l.name, COUNT(lm.id)::int AS member_count
    FROM public.leagues l
    LEFT JOIN public.league_members lm ON lm.league_id = l.id
    WHERE l.name = ${LEAGUE_NAME}
    GROUP BY l.id, l.name
    LIMIT 1
  `;
  const league = leagues[0];

  if (!league) {
    console.error(`❌ League "${LEAGUE_NAME}" introuvable en DB. Créez-la depuis l'app d'abord.`);
    process.exit(1);
  }
  console.log(`✅ League : ${league.name} (${league.id}) — ${league.member_count} membres existants`);

  // 2. Récupérer tous les fixtures disponibles
  const fixtures = await prisma.$queryRaw<{
    id: string; home_name: string; away_name: string;
    status: string; home_score: number | null; away_score: number | null;
  }[]>`
    SELECT id, home_name, away_name, status, home_score, away_score
    FROM ds.ds_fixtures
    WHERE status IN ('FINISHED', 'LIVE', 'SCHEDULED')
    ORDER BY
      CASE status WHEN 'FINISHED' THEN 0 WHEN 'LIVE' THEN 1 ELSE 2 END,
      scheduled_at ASC
  `;
  const finished  = fixtures.filter(f => f.status === 'FINISHED').length;
  const remaining = fixtures.length - finished;
  console.log(`✅ ${fixtures.length} matchs (${finished} terminés, ${remaining} à venir/live)\n`);

  // 3. Créer les joueurs, les ajouter à la league, créer les pronos
  for (let i = 0; i < PLAYERS.length; i++) {
    const p = PLAYERS[i];
    const email = p.username + SEED_EMAIL_DOMAIN;

    // Vérifier si le joueur existe déjà
    const existing = await prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM public.users WHERE email = ${email}
    `;

    let userId: string;
    if (existing[0]) {
      userId = existing[0].id;
      console.log(`⚠️  ${p.username} existe déjà (${userId}) — skip création`);
    } else {
      userId = crypto.randomUUID();
      const avatarUrl = `https://api.dicebear.com/9.x/avataaars/png?seed=${p.username}&size=128&backgroundColor=${p.avatarBg}`;
      await prisma.$executeRaw`
        INSERT INTO public.users (id, email, username, first_name, last_name, date_of_birth, role, xp, level, avatar_url, created_at, updated_at)
        VALUES (
          ${userId}::uuid, ${email}, ${p.username},
          ${p.firstName}, ${p.lastName}, ${p.dob}::date,
          'USER'::"Role", 0, 1, ${avatarUrl},
          NOW(), NOW()
        )
      `;
      console.log(`✅ ${p.username} créé (${userId})`);
    }

    // Ajouter à la league (idempotent)
    await prisma.$executeRaw`
      INSERT INTO public.league_members (id, league_id, user_id, role, total_points, joined_at)
      VALUES (${crypto.randomUUID()}::uuid, ${league.id}::uuid, ${userId}::uuid, 'MEMBER'::"LeagueRole", 0, NOW())
      ON CONFLICT (league_id, user_id) DO NOTHING
    `;

    // Créer les pronos
    let inserted = 0;
    let skipped  = 0;
    for (const fixture of fixtures) {
      const pred = buildPrediction(i, fixture.home_score, fixture.away_score);
      const rows = await prisma.$executeRaw`
        INSERT INTO public.predictions
          (id, user_id, fixture_id, league_id, prediction, submitted_at, scoring_status,
           points_base, points_bonus_match, points_bonus_meta, points_multiplier, points_penalty, created_at, updated_at)
        VALUES (
          ${crypto.randomUUID()}::uuid, ${userId}::uuid, ${fixture.id}::uuid, ${league.id}::uuid,
          ${JSON.stringify(pred)}::jsonb,
          NOW() - INTERVAL '1 hour',
          'PENDING'::"ScoringStatus",
          0, 0, 0, 1.0, 0, NOW(), NOW()
        )
        ON CONFLICT (user_id, fixture_id, league_id) DO NOTHING
      `;
      if (Number(rows) > 0) inserted++; else skipped++;
    }
    console.log(`   → ${inserted} pronos insérés, ${skipped} ignorés (déjà existants)`);
  }

  console.log('\n✅ Seed terminé.');
  console.log('👉 Les pronos sur matchs terminés seront scorés au prochain redémarrage de l\'API (catch-up).');
  console.log('   Ou déclenche manuellement : ssh ec2 "docker restart pronoapp-api"');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
