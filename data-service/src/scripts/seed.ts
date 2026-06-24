/**
 * seed.ts — Seed minimal post-wipe (US-052)
 *
 * Insère uniquement le sport FOOTBALL dans ds_sports.
 * Les compétitions et fixtures seront peuplées en US-053.
 *
 * Usage : pnpm data-service:seed
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
import { PrismaClient } from '@prisma/client-ds';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const prisma = new PrismaClient();

async function main() {
  console.log('\n🌱 Seed minimal FOOTBALL — post-wipe\n');

  await prisma.dsSport.upsert({
    where:  { slug: 'FOOTBALL' },
    update: {},
    create: { slug: 'FOOTBALL' },
  });
  console.log('  ✅ FOOTBALL sport seeded');

  const sportCount = await prisma.dsSport.count();
  const compCount  = await prisma.dsCompetition.count();
  const fixCount   = await prisma.dsFixture.count();
  console.log(`\n  Sports       : ${sportCount}`);
  console.log(`  Compétitions : ${compCount}`);
  console.log(`  Fixtures     : ${fixCount}`);
  console.log('\n🎉 Seed terminé\n');
}

main()
  .catch(e => { console.error('Fatal:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
