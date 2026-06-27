/**
 * seed-test-players.ts — Crée 5 joueurs factices avec pronos pour tester l'app
 *
 * Ce que ça fait :
 *   - 5 joueurs (seed_alice … seed_emma) avec email @seed.pronoapp.test
 *   - Ajoutés à la 1ère league "CDM" trouvée en DB
 *   - Pronos sur les 6 derniers matchs FINISHED + 2 SCHEDULED/LIVE
 *   - scoring_status = PENDING → scorés automatiquement au démarrage de l'API
 *
 * Rollback : pnpm data-service:seed-test-players:rollback
 *
 * Usage : pnpm data-service:seed-test-players
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
import { PrismaClient } from '@prisma/client-ds';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const prisma = new PrismaClient();

const SEED_EMAIL_DOMAIN = '@seed.pronoapp.test';

const PLAYERS = [
  { username: 'seed_alice',  firstName: 'Alice',  lastName: 'Dupont',  dob: '1995-03-12' },
  { username: 'seed_bob',    firstName: 'Bob',    lastName: 'Martin',  dob: '1992-07-24' },
  { username: 'seed_carlos', firstName: 'Carlos', lastName: 'Silva',   dob: '1998-11-05' },
  { username: 'seed_diana',  firstName: 'Diana',  lastName: 'Leroy',   dob: '1996-01-30' },
  { username: 'seed_emma',   firstName: 'Emma',   lastName: 'Petit',   dob: '2000-09-15' },
];

// Stratégies de prono par joueur (homeScore, awayScore)
// La "logique" de chaque joueur : alice=domicile, bob=nul, carlos=extérieur, diana=correct, emma=random
function buildPrediction(
  playerIdx: number,
  homeScore: number | null,
  awayScore: number | null,
): { homeScore: number; awayScore: number } {
  const h = homeScore ?? 1;
  const a = awayScore ?? 1;

  switch (playerIdx) {
    case 0: // alice : toujours parie sur la domicile
      return { homeScore: Math.max(h, 1), awayScore: Math.max(0, a - 1) };
    case 1: // bob : toujours parie nul
      return { homeScore: 1, awayScore: 1 };
    case 2: // carlos : toujours parie sur l'extérieur
      return { homeScore: Math.max(0, h - 1), awayScore: Math.max(a, 1) };
    case 3: // diana : score exact (parfaite)
      return { homeScore: h, awayScore: a };
    case 4: // emma : inverse le score (toujours faux)
      return { homeScore: a, awayScore: h };
    default:
      return { homeScore: 1, awayScore: 0 };
  }
}

async function main() {
  console.log('🌱 Seed joueurs de test...\n');

  // 1. Trouver la league CDM la plus peuplée (celle de l'utilisateur principal)
  const league = await prisma.$queryRaw<{ id: string; name: string; member_count: number }[]>`
    SELECT l.id, l.name, COUNT(lm.id)::int AS member_count
    FROM public.leagues l
    JOIN public.league_members lm ON lm.league_id = l.id
    WHERE l.name = 'CDM'
    GROUP BY l.id, l.name
    ORDER BY member_count DESC
    LIMIT 1
  `.then(rows => rows[0]);

  if (!league) {
    console.error('❌ Aucune league "CDM" trouvée. Créez-en une depuis l\'app d\'abord.');
    process.exit(1);
  }
  console.log(`✅ League : ${league.name} (${league.id}) — ${league.member_count} membres`);

  // 2. Récupérer TOUS les fixtures : tous les FINISHED + tous les SCHEDULED/LIVE
  const fixtures = await prisma.$queryRaw<{
    id: string; home_name: string; away_name: string;
    status: string; home_score: number | null; away_score: number | null;
  }[]>`
    SELECT id, home_name, away_name, status, home_score, away_score
    FROM ds.ds_fixtures
    WHERE status IN ('FINISHED', 'LIVE', 'SCHEDULED')
    ORDER BY
      CASE status WHEN 'FINISHED' THEN 0 WHEN 'LIVE' THEN 1 ELSE 2 END,
      scheduled_at DESC
  `;
  console.log(`✅ ${fixtures.length} matchs sélectionnés (${fixtures.filter(f => f.status === 'FINISHED').length} terminés, ${fixtures.filter(f => f.status !== 'FINISHED').length} à venir/live)`);

  // 3. Créer les joueurs
  for (let i = 0; i < PLAYERS.length; i++) {
    const p = PLAYERS[i];

    // Vérifier si déjà existant
    const existing = await prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM public.users WHERE email = ${p.username + SEED_EMAIL_DOMAIN}
    `.then(rows => rows[0]);

    if (existing) {
      console.log(`⚠️  ${p.username} existe déjà — skip`);
      continue;
    }

    const userId = crypto.randomUUID();

    await prisma.$executeRaw`
      INSERT INTO public.users (id, email, username, first_name, last_name, date_of_birth, role, xp, level, created_at, updated_at)
      VALUES (
        ${userId}::uuid,
        ${p.username + SEED_EMAIL_DOMAIN},
        ${p.username},
        ${p.firstName},
        ${p.lastName},
        ${p.dob}::date,
        'USER'::"Role",
        0, 1,
        NOW(), NOW()
      )
    `;

    // Ajouter à la league
    await prisma.$executeRaw`
      INSERT INTO public.league_members (id, league_id, user_id, role, total_points, joined_at)
      VALUES (
        ${crypto.randomUUID()}::uuid,
        ${league.id}::uuid,
        ${userId}::uuid,
        'MEMBER'::"LeagueRole",
        0, NOW()
      )
    `;

    // Créer les pronos
    let predCount = 0;
    for (const fixture of fixtures) {
      const pred = buildPrediction(i, fixture.home_score, fixture.away_score);
      const predId = crypto.randomUUID();

      await prisma.$executeRaw`
        INSERT INTO public.predictions
          (id, user_id, fixture_id, league_id, prediction, submitted_at, scoring_status, points_base, points_bonus_match, points_bonus_meta, points_multiplier, points_penalty, created_at, updated_at)
        VALUES (
          ${predId}::uuid,
          ${userId}::uuid,
          ${fixture.id}::uuid,
          ${league.id}::uuid,
          ${JSON.stringify(pred)}::jsonb,
          NOW() - INTERVAL '1 hour',
          'PENDING'::"ScoringStatus",
          0, 0, 0, 1.0, 0,
          NOW(), NOW()
        )
        ON CONFLICT (user_id, fixture_id, league_id) DO NOTHING
      `;
      predCount++;
    }

    console.log(`✅ ${p.username} créé — ${predCount} pronos`);
  }

  console.log('\n✅ Seed terminé.');
  console.log('👉 Relance l\'API pour déclencher le scoring automatique des matchs terminés.');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
