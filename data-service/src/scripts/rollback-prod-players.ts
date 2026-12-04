/**
 * rollback-prod-players.ts — Supprime les joueurs factices de la DB Neon
 *
 * Usage :
 *   DATABASE_URL=<neon_url> pnpm data-service:seed-prod-players:rollback
 */

import * as readline from 'readline';
import { PrismaClient } from '@prisma/client-ds';

if (!process.env.DATABASE_URL) {
  console.error('❌ DATABASE_URL manquant.');
  process.exit(1);
}

const prisma = new PrismaClient();
const SEED_EMAIL_DOMAIN = '@seed.pronoapp.test';

async function confirm(): Promise<void> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => {
    rl.question('Tape ROLLBACK pour confirmer la suppression des joueurs seed : ', answer => {
      rl.close();
      if (answer.trim() !== 'ROLLBACK') {
        console.log('Annulé.');
        process.exit(0);
      }
      resolve();
    });
  });
}

async function main() {
  await confirm();

  const users = await prisma.$queryRaw<{ id: string; username: string }[]>`
    SELECT id, username FROM public.users WHERE email LIKE ${'%' + SEED_EMAIL_DOMAIN}
  `;

  if (users.length === 0) {
    console.log('Aucun joueur seed trouvé.');
    return;
  }

  const ids = users.map(u => u.id);
  console.log(`🗑  Suppression de ${ids.length} joueur(s) : ${users.map(u => u.username).join(', ')}`);

  const predResult = await prisma.$executeRaw`
    DELETE FROM public.predictions WHERE user_id = ANY(${ids}::uuid[])
  `;
  console.log(`✓ predictions : ${predResult} lignes supprimées`);

  const memberResult = await prisma.$executeRaw`
    DELETE FROM public.league_members WHERE user_id = ANY(${ids}::uuid[])
  `;
  console.log(`✓ league_members : ${memberResult} lignes supprimées`);

  const userResult = await prisma.$executeRaw`
    DELETE FROM public.users WHERE id = ANY(${ids}::uuid[])
  `;
  console.log(`✓ users : ${userResult} lignes supprimées`);

  console.log('\n✅ Rollback terminé.');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
