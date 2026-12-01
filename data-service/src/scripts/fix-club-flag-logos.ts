/**
 * fix-club-flag-logos.ts — Rattrapage BUG-022
 *
 * Des clubs dont le TLA coïncide avec un code FIFA (ROM, BOL, FRO…) ont reçu un drapeau
 * flagcdn.com au lieu de leur écusson. L'upsert n'écrit les logos qu'à la création :
 * ce script recharge les matchs concernés chez football-data.org et réécrit les logos
 * via l'adapter corrigé. Ne touche qu'aux compétitions de clubs (≠ WC, EC).
 *
 * Idempotent : un second passage ne trouve plus rien à corriger.
 *
 * Usage : pnpm data-service:fix-club-flag-logos [--dry-run]
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '@prisma/client-ds';
import { FootballDataClient } from '../footballdata/football-data.client';
import { FdMatch } from '../footballdata/football-data.types';
import { footballAdapter, NATIONAL_TEAM_COMPETITIONS } from '../worker/adapters/football.adapter';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const CHUNK_DAYS = 60;
const DRY_RUN = process.argv.includes('--dry-run');

const prisma = new PrismaClient();
const client = new FootballDataClient({ get: (key: string) => process.env[key] } as unknown as ConfigService);

const toDay = (d: Date) => d.toISOString().slice(0, 10);

async function fetchMatches(code: string, from: Date, to: Date): Promise<Map<string, FdMatch>> {
  const byId = new Map<string, FdMatch>();
  for (let start = new Date(from); start <= to; start = new Date(start.getTime() + CHUNK_DAYS * 86_400_000)) {
    const end = new Date(Math.min(start.getTime() + (CHUNK_DAYS - 1) * 86_400_000, to.getTime()));
    for (const m of await client.getMatches(code, toDay(start), toDay(end))) byId.set(String(m.id), m);
  }
  return byId;
}

async function main() {
  console.log(`\n🛠  BUG-022 — rattrapage des logos drapeau sur les compétitions de clubs${DRY_RUN ? ' (dry-run)' : ''}\n`);

  const affected = await prisma.dsFixture.findMany({
    where: {
      competition: { external_id: { notIn: [...NATIONAL_TEAM_COMPETITIONS] } },
      OR: [{ home_logo: { contains: 'flagcdn.com' } }, { away_logo: { contains: 'flagcdn.com' } }],
    },
    select: {
      id: true, external_id: true, scheduled_at: true, home_name: true, away_name: true,
      home_logo: true, away_logo: true,
      competition: { select: { external_id: true } },
    },
  });

  if (affected.length === 0) {
    console.log('  ✅ Aucune fixture à corriger\n');
    return;
  }

  const byCompetition = new Map<string, typeof affected>();
  for (const f of affected) {
    const code = f.competition.external_id;
    if (!byCompetition.has(code)) byCompetition.set(code, []);
    byCompetition.get(code)!.push(f);
  }

  let updated = 0;
  let notFound = 0;
  for (const [code, fixtures] of byCompetition) {
    const dates = fixtures.map((f) => f.scheduled_at.getTime());
    const matches = await fetchMatches(code, new Date(Math.min(...dates)), new Date(Math.max(...dates)));

    for (const f of fixtures) {
      const match = matches.get(f.external_id);
      if (!match) {
        notFound++;
        console.log(`  ⚠️  ${code} ${f.home_name} – ${f.away_name} : match ${f.external_id} introuvable chez le provider`);
        continue;
      }
      const { homeLogo, awayLogo } = footballAdapter.toParticipants(match);
      if (homeLogo === f.home_logo && awayLogo === f.away_logo) continue;
      if (!DRY_RUN) {
        await prisma.dsFixture.update({ where: { id: f.id }, data: { home_logo: homeLogo, away_logo: awayLogo } });
      }
      updated++;
    }
    console.log(`  ✓ ${code} : ${fixtures.length} fixture(s) concernée(s)`);
  }

  console.log(`\n  ds_fixtures : ${updated} ligne(s) ${DRY_RUN ? 'à corriger' : 'corrigée(s)'}, ${notFound} introuvable(s)\n`);
}

main()
  .catch((e) => { console.error('Fatal:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
