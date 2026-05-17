/**
 * reset-competitions.ts — Réinitialise toutes les données de compétitions et fixtures
 *
 * Supprime dans l'ordre des FK :
 *   ds_fixture_events → ds_fixture_scores → ds_fixture_stats →
 *   ds_fixtures → ds_sync_logs → ds_competitions → (ds_sports conservés)
 *
 * La table publique `predictions` n'est PAS touchée (références via ds_fixtures déjà supprimées).
 *
 * Usage :
 *   pnpm data-service:reset-competitions
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
import * as readline from 'readline';
import { PrismaClient } from '@prisma/client-ds';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const prisma = new PrismaClient();

function prompt(question: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(question, (ans) => { rl.close(); resolve(ans); }));
}

async function main() {
  console.log('\n⚠️  RÉINITIALISATION DES COMPÉTITIONS\n');
  console.log('Cette opération supprime :');
  console.log('  - Tous les événements de fixtures (ds_fixture_events)');
  console.log('  - Tous les scores détaillés (ds_fixture_scores)');
  console.log('  - Toutes les stats (ds_fixture_stats)');
  console.log('  - Tous les matchs (ds_fixtures)');
  console.log('  - Tous les logs de sync (ds_sync_logs)');
  console.log('  - Toutes les compétitions (ds_competitions)');
  console.log('\nLes sports (ds_sports) sont conservés.\n');

  const [counts] = await prisma.$queryRaw<{ competitions: bigint; fixtures: bigint }[]>`
    SELECT
      (SELECT COUNT(*) FROM ds.ds_competitions) AS competitions,
      (SELECT COUNT(*) FROM ds.ds_fixtures) AS fixtures
  `;
  console.log(`État actuel : ${counts.competitions} compétitions, ${counts.fixtures} fixtures\n`);

  if (counts.competitions === BigInt(0) && counts.fixtures === BigInt(0)) {
    console.log('✅ Les tables sont déjà vides. Rien à faire.\n');
    return;
  }

  const answer = await prompt('Tapez RESET pour confirmer la suppression : ');
  if (answer.trim() !== 'RESET') {
    console.log('\nOpération annulée.\n');
    return;
  }

  console.log('\nSuppression en cours...');

  const events = await prisma.$executeRaw`DELETE FROM ds.ds_fixture_events`;
  console.log(`  ds_fixture_events : ${events} lignes supprimées`);

  const scores = await prisma.$executeRaw`DELETE FROM ds.ds_fixture_scores`;
  console.log(`  ds_fixture_scores : ${scores} lignes supprimées`);

  const stats = await prisma.$executeRaw`DELETE FROM ds.ds_fixture_stats`;
  console.log(`  ds_fixture_stats  : ${stats} lignes supprimées`);

  const fixtures = await prisma.$executeRaw`DELETE FROM ds.ds_fixtures`;
  console.log(`  ds_fixtures       : ${fixtures} lignes supprimées`);

  const syncLogs = await prisma.$executeRaw`DELETE FROM ds.ds_sync_logs`;
  console.log(`  ds_sync_logs      : ${syncLogs} lignes supprimées`);

  const competitions = await prisma.$executeRaw`DELETE FROM ds.ds_competitions`;
  console.log(`  ds_competitions   : ${competitions} lignes supprimées`);

  console.log('\n✅ Réinitialisation terminée.\n');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
