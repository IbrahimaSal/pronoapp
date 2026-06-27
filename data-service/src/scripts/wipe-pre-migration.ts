/**
 * wipe-pre-migration.ts — Wipe complet DB avant migration US-052
 *
 * Truncate dans l'ordre FK :
 *   1. ds_fixture_events (n'existe plus, skip)
 *   2. ds_fixture_scores
 *   3. ds_fixtures
 *   4. ds_competitions
 *   5. ds_sports
 *   6. ds_sync_logs
 *   7. predictions (côté api/ — schema public)
 *   8. scoring_history (si existante)
 *
 * Usage : pnpm data-service:wipe:pre-migration
 * Requiert confirmation interactive : saisir "WIPE" en majuscules.
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
import * as readline from 'readline';
import { PrismaClient } from '@prisma/client-ds';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const prisma = new PrismaClient();

function ask(question: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => rl.question(question, answer => { rl.close(); resolve(answer); }));
}

async function countRows(table: string, schema = 'ds'): Promise<number> {
  const result = await prisma.$queryRawUnsafe<{ count: bigint }[]>(
    `SELECT COUNT(*) AS count FROM ${schema}.${table}`,
  );
  return Number(result[0]?.count ?? 0);
}

async function main() {
  console.log('\n⚠️  WIPE PRÉ-MIGRATION US-052\n');
  console.log('Tables ciblées :');
  console.log('  [ds]     ds_fixture_scores');
  console.log('  [ds]     ds_fixtures');
  console.log('  [ds]     ds_competitions');
  console.log('  [ds]     ds_sports');
  console.log('  [ds]     ds_sync_logs');
  console.log('  [public] predictions');
  console.log('  [public] scoring_history (si existante)\n');

  const answer = await ask('Saisir "WIPE" pour confirmer : ');
  if (answer.trim() !== 'WIPE') {
    console.log('\n❌ Confirmation refusée — wipe annulé.\n');
    process.exit(0);
  }

  console.log('\n🔥 Wipe en cours...\n');

  // 1. ds_fixture_scores
  const scoresBefore = await countRows('ds_fixture_scores');
  await prisma.$executeRawUnsafe(`TRUNCATE ds.ds_fixture_scores CASCADE`);
  console.log(`  ✅ ds_fixture_scores : ${scoresBefore} lignes supprimées`);

  // 2. ds_fixtures
  const fixturesBefore = await countRows('ds_fixtures');
  await prisma.$executeRawUnsafe(`TRUNCATE ds.ds_fixtures CASCADE`);
  console.log(`  ✅ ds_fixtures       : ${fixturesBefore} lignes supprimées`);

  // 3. ds_competitions (FK league_competitions dans public)
  await prisma.$executeRawUnsafe(`DELETE FROM public.league_competitions`);
  const compsBefore = await countRows('ds_competitions');
  await prisma.$executeRawUnsafe(`TRUNCATE ds.ds_competitions CASCADE`);
  console.log(`  ✅ ds_competitions   : ${compsBefore} lignes supprimées`);

  // 4. ds_sports
  const sportsBefore = await countRows('ds_sports');
  await prisma.$executeRawUnsafe(`TRUNCATE ds.ds_sports CASCADE`);
  console.log(`  ✅ ds_sports         : ${sportsBefore} lignes supprimées`);

  // 5. ds_sync_logs
  const syncLogsBefore = await countRows('ds_sync_logs');
  await prisma.$executeRawUnsafe(`TRUNCATE ds.ds_sync_logs`);
  console.log(`  ✅ ds_sync_logs      : ${syncLogsBefore} lignes supprimées`);

  // 6. predictions (public)
  const predsBefore = await countRows('predictions', 'public');
  await prisma.$executeRawUnsafe(`TRUNCATE public.predictions CASCADE`);
  console.log(`  ✅ predictions       : ${predsBefore} lignes supprimées`);

  // 7. scoring_history (si existante)
  try {
    const shBefore = await countRows('scoring_history', 'public');
    await prisma.$executeRawUnsafe(`TRUNCATE public.scoring_history CASCADE`);
    console.log(`  ✅ scoring_history   : ${shBefore} lignes supprimées`);
  } catch {
    console.log(`  ℹ️  scoring_history   : table absente — skip`);
  }

  console.log('\n🎉 Wipe terminé.\n');
  console.log('Prochaines étapes :');
  console.log('  1. pnpm data-service:prisma:migrate  (migration cleanup_post_migration)');
  console.log('  2. pnpm data-service:seed             (seed minimal FOOTBALL)\n');
}

main()
  .catch(e => { console.error('Fatal:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
