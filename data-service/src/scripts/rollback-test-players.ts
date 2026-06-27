/**
 * rollback-test-players.ts — Supprime tous les joueurs créés par seed-test-players
 *
 * Supprime les users @seed.pronoapp.test.
 * Le cascade Prisma nettoie automatiquement :
 *   predictions, league_members, rankings, user_badges, refresh_tokens
 *
 * Usage : pnpm data-service:seed-test-players:rollback
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
import { PrismaClient } from '@prisma/client-ds';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const prisma = new PrismaClient();
const SEED_EMAIL_DOMAIN = '@seed.pronoapp.test';

async function main() {
  const users = await prisma.$queryRaw<{ id: string; username: string }[]>`
    SELECT id, username FROM public.users WHERE email LIKE ${'%' + SEED_EMAIL_DOMAIN}
  `;

  if (users.length === 0) {
    console.log('ℹ️  Aucun joueur de test à supprimer.');
    return;
  }

  console.log(`🗑️  Suppression de ${users.length} joueurs de test :`);
  users.forEach(u => console.log(`   - ${u.username}`));

  const ids = users.map(u => u.id);

  // La FK onDelete: Cascade nettoie predictions, league_members, rankings, user_badges
  await prisma.$executeRaw`
    DELETE FROM public.users WHERE id = ANY(${ids}::uuid[])
  `;

  console.log(`\n✅ ${users.length} joueur(s) supprimé(s) et toutes leurs données associées.`);
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
