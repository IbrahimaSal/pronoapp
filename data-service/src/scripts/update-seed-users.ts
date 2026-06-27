/**
 * update-seed-users.ts — Met à jour les seed users et leurs pronos
 *
 * Ce que ça fait :
 *   1. Renomme les seed users (supprime le préfixe seed_)
 *   2. Ajoute le superuser + seed users à la league CDM
 *   3. Upsert les pronos pour TOUS les fixtures :
 *      - FINISHED : score exact pour tout le monde → points maximaux au scoring
 *      - SCHEDULED/LIVE : stratégie par joueur (alice=domicile, bob=nul, etc.)
 *   4. scoring_status = PENDING → scorés automatiquement au démarrage de l'API
 *
 * Usage : pnpm data-service:update-seed-users
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
import { PrismaClient } from '@prisma/client-ds';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const prisma = new PrismaClient();

const SEED_EMAIL_DOMAIN = '@seed.pronoapp.test';

// Index stable : alice=0, bob=1, carlos=2, diana=3, emma=4, superuser=5
function buildPrediction(
  playerIdx: number,
  homeScore: number | null,
  awayScore: number | null,
  isFinished: boolean,
): { homeScore: number; awayScore: number } {
  const h = homeScore ?? 1;
  const a = awayScore ?? 1;

  // Pour les matchs terminés, tous reçoivent le score exact
  if (isFinished) return { homeScore: h, awayScore: a };

  // Pour les matchs futurs/live : stratégie par joueur
  switch (playerIdx) {
    case 0: // alice : domicile
      return { homeScore: Math.max(h, 1), awayScore: Math.max(a - 1, 0) };
    case 1: // bob : nul
      return { homeScore: 1, awayScore: 1 };
    case 2: // carlos : extérieur
      return { homeScore: Math.max(h - 1, 0), awayScore: Math.max(a, 1) };
    case 3: // diana : score exact (ou 1-1 si pas de score)
      return { homeScore: h, awayScore: a };
    case 4: // emma : inversé
      return { homeScore: a, awayScore: h };
    default: // superuser
      return { homeScore: 1, awayScore: 1 };
  }
}

async function main() {
  console.log('🔄 Update seed users + pronos...\n');

  // ── 1. Renommer les seed users ─────────────────────────────────────────────
  const seedUsers = await prisma.$queryRaw<{ id: string; username: string }[]>`
    SELECT id, username FROM public.users WHERE email LIKE ${`%${SEED_EMAIL_DOMAIN}`}
  `;

  if (seedUsers.length === 0) {
    console.log('⚠️  Aucun seed user trouvé. Lance d\'abord pnpm data-service:seed-test-players');
    process.exit(1);
  }

  for (const u of seedUsers) {
    const newUsername = u.username.replace(/^seed_/, '');
    const conflict = await prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM public.users WHERE username = ${newUsername} AND id <> ${u.id}::uuid
    `.then(rows => rows[0]);

    if (conflict) {
      console.log(`⚠️  Conflit username "${newUsername}" déjà pris — ${u.username} non renommé`);
    } else {
      await prisma.$executeRaw`
        UPDATE public.users SET username = ${newUsername}, updated_at = NOW()
        WHERE id = ${u.id}::uuid
      `;
      console.log(`✅ Renommé : ${u.username} → ${newUsername}`);
    }
  }

  // ── 2. Recharger les seed users + trouver le superuser ────────────────────
  const updatedSeedUsers = await prisma.$queryRaw<{ id: string; username: string }[]>`
    SELECT id, username FROM public.users WHERE email LIKE ${`%${SEED_EMAIL_DOMAIN}`}
    ORDER BY username
  `;

  const superuser = await prisma.$queryRaw<{ id: string; username: string }[]>`
    SELECT id, username FROM public.users WHERE role = 'SUPERADMIN'::"Role" LIMIT 1
  `.then(rows => rows[0]);

  if (!superuser) {
    console.error('❌ Superuser introuvable');
    process.exit(1);
  }
  console.log(`\n✅ Superuser : ${superuser.username}`);
  console.log(`✅ Seed users : ${updatedSeedUsers.map(u => u.username).join(', ')}\n`);

  // ── 3. Trouver la league CDM ──────────────────────────────────────────────
  const league = await prisma.$queryRaw<{ id: string; name: string }[]>`
    SELECT l.id, l.name
    FROM public.leagues l
    JOIN public.league_members lm ON lm.league_id = l.id
    WHERE l.name = 'CDM'
    GROUP BY l.id, l.name
    ORDER BY COUNT(lm.id) DESC
    LIMIT 1
  `.then(rows => rows[0]);

  if (!league) {
    console.error('❌ Aucune league "CDM" trouvée. Créez-en une depuis l\'app d\'abord.');
    process.exit(1);
  }
  console.log(`✅ League : ${league.name} (${league.id})\n`);

  // ── 4. Ajouter tous les users à la league (si absents) ───────────────────
  const allUsers = [superuser, ...updatedSeedUsers];
  for (const u of allUsers) {
    await prisma.$executeRaw`
      INSERT INTO public.league_members (id, league_id, user_id, role, total_points, joined_at)
      VALUES (
        ${crypto.randomUUID()}::uuid,
        ${league.id}::uuid,
        ${u.id}::uuid,
        'MEMBER'::"LeagueRole",
        0, NOW()
      )
      ON CONFLICT (league_id, user_id) DO NOTHING
    `;
  }
  console.log(`✅ ${allUsers.length} users dans la league\n`);

  // ── 5. Récupérer tous les fixtures ────────────────────────────────────────
  const fixtures = await prisma.$queryRaw<{
    id: string; home_name: string; away_name: string;
    status: string; home_score: number | null; away_score: number | null;
  }[]>`
    SELECT id, home_name, away_name, status, home_score, away_score
    FROM ds.ds_fixtures
    WHERE status IN ('FINISHED', 'LIVE', 'SCHEDULED')
    ORDER BY scheduled_at DESC
  `;
  const finished  = fixtures.filter(f => f.status === 'FINISHED').length;
  const scheduled = fixtures.filter(f => f.status !== 'FINISHED').length;
  console.log(`✅ ${fixtures.length} fixtures (${finished} terminés, ${scheduled} à venir/live)\n`);

  // ── 6. Upsert des prédictions ─────────────────────────────────────────────
  // Ordre stable : seed users triés alphabétiquement (alice=0…emma=4), superuser=5
  const orderedUsers = [...updatedSeedUsers, superuser];

  for (let i = 0; i < orderedUsers.length; i++) {
    const u = orderedUsers[i];
    let upserted = 0;

    for (const fixture of fixtures) {
      const isFinished = fixture.status === 'FINISHED';
      const pred = buildPrediction(i, fixture.home_score, fixture.away_score, isFinished);
      const predId = crypto.randomUUID();

      await prisma.$executeRaw`
        INSERT INTO public.predictions
          (id, user_id, fixture_id, league_id, prediction, submitted_at,
           scoring_status, points_base, points_bonus_match, points_bonus_meta,
           points_multiplier, points_penalty, created_at, updated_at)
        VALUES (
          ${predId}::uuid,
          ${u.id}::uuid,
          ${fixture.id}::uuid,
          ${league.id}::uuid,
          ${JSON.stringify(pred)}::jsonb,
          NOW() - INTERVAL '1 hour',
          'PENDING'::"ScoringStatus",
          0, 0, 0, 1.0, 0,
          NOW(), NOW()
        )
        ON CONFLICT (user_id, fixture_id, league_id)
        DO UPDATE SET
          prediction     = EXCLUDED.prediction,
          submitted_at   = EXCLUDED.submitted_at,
          scoring_status = 'PENDING'::"ScoringStatus",
          updated_at     = NOW()
      `;
      upserted++;
    }

    console.log(`✅ ${u.username} — ${upserted} pronos upsertés`);
  }

  console.log('\n✅ Terminé.');
  console.log('👉 Redémarre l\'API pour déclencher le scoring automatique des matchs terminés.');
}

main()
  .catch(e => { console.error('Fatal:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
