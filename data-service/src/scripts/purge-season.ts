/**
 * purge-season.ts — Supprime les fixtures dont scheduled_at > competition.season_end
 *
 * Usage :
 *   pnpm data-service:purge-season
 *   make db-purge-season
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
import { PrismaClient } from '@prisma/client-ds';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const prisma = new PrismaClient();

async function main() {
  console.log('\n🗑  Purge fixtures hors-saison...\n');

  // Diagnostic : combien sont concernés par compétition
  const rows = await prisma.$queryRaw<{ name: string; count: bigint }[]>`
    SELECT c.name, COUNT(f.id) AS count
    FROM ds.ds_fixtures f
    JOIN ds.ds_competitions c ON f.competition_id = c.id
    WHERE c.season_end IS NOT NULL
      AND f.scheduled_at > c.season_end
    GROUP BY c.name
    ORDER BY count DESC
  `;

  if (rows.length === 0) {
    console.log('  ✅ Aucun fixture hors-saison en base.\n');
    return;
  }

  console.log('  Fixtures hors-saison détectés :');
  for (const r of rows) {
    console.log(`    • ${r.name.padEnd(35)} ${r.count} fixture(s)`);
  }

  const purged = await prisma.$executeRaw`
    DELETE FROM ds.ds_fixtures
    WHERE id IN (
      SELECT f.id
      FROM ds.ds_fixtures f
      JOIN ds.ds_competitions c ON f.competition_id = c.id
      WHERE c.season_end IS NOT NULL
        AND f.scheduled_at > c.season_end
    )
  `;

  console.log(`\n  ✅ ${purged} fixture(s) supprimé(s).\n`);
}

main()
  .catch(e => { console.error('Fatal:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
