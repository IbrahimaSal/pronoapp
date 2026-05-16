/**
 * seed.ts — First Seed (t=0)
 *
 * Remplit ds_sports, ds_competitions et ds_fixtures depuis competitions.json + AllSportsAPI.
 * Enregistre un log horodaté dans ds_sync_logs (type: FIRST_SEED).
 *
 * Usage :
 *   pnpm data-service:seed           → seed complet
 *   pnpm data-service:seed --clean   → vide fixtures avant seed
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';
import axios from 'axios';
import { PrismaClient } from '@prisma/client-ds';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const prisma = new PrismaClient();
const CLEAN  = process.argv.includes('--clean');

const FOOTBALL_KEY = process.env.ALLSPORTS_FOOTBALL_KEY!;
const OTHER_KEY    = process.env.ALLSPORTS_KEY!;
const BASE_URL     = 'https://apiv2.allsportsapi.com';

const SPORT_PATH: Record<string, string> = {
  FOOTBALL:   'football',
  BASKETBALL: 'basketball',
  TENNIS:     'tennis',
};

// ─── URLs utilisées ───────────────────────────────────────────────────────────
// GET https://apiv2.allsportsapi.com/{sport}/?met=Fixtures&APIkey={key}&leagueId={id}&from={YYYY-MM-DD}&to={YYYY-MM-DD}
// Football key  : ALLSPORTS_FOOTBALL_KEY
// Basket/Tennis : ALLSPORTS_KEY

// ─── Plages de saison ─────────────────────────────────────────────────────────

function currentSeason(sport: string): string {
  const now   = new Date();
  const year  = now.getFullYear();
  const month = now.getMonth();
  if (sport === 'TENNIS')     return String(year);
  if (sport === 'BASKETBALL') return `${year - 1}/${year}`;
  const start = month >= 7 ? year : year - 1;
  return `${start}/${start + 1}`;
}

function isCurrentSeason(sport: string, leagueSeason?: string): boolean {
  if (!leagueSeason) return true;
  return leagueSeason.replace(/-/g, '/') === currentSeason(sport);
}

function seasonRange(sport: string): { from: string; to: string } {
  const now   = new Date();
  const year  = now.getFullYear();
  const month = now.getMonth();

  if (sport === 'BASKETBALL') return { from: `${year - 1}-10-01`, to: `${year}-07-31` };
  if (sport === 'TENNIS')     return { from: `${year}-01-01`,     to: `${year}-12-31` };
  const start = month >= 7 ? year : year - 1;
  return { from: `${start}-08-01`, to: `${start + 1}-07-31` };
}

// ─── AllSportsAPI ─────────────────────────────────────────────────────────────

async function fetchFixtures(sport: string, leagueId: string, from: string, to: string): Promise<any[]> {
  const apiKey = sport === 'FOOTBALL' ? FOOTBALL_KEY : OTHER_KEY;
  const url    = `${BASE_URL}/${SPORT_PATH[sport]}/`;
  const params = { met: 'Fixtures', APIkey: apiKey, leagueId, from, to };

  console.log(`     → GET ${url}?met=Fixtures&leagueId=${leagueId}&from=${from}&to=${to}`);

  try {
    const { data } = await axios.get(url, { params, timeout: 15000 });
    const result = data?.result ?? [];
    // AllSports retourne [{}] (objet vide) quand aucun résultat — filtrer les invalides
    return Array.isArray(result) ? result.filter((r: any) => r?.event_key != null) : [];
  } catch (e: any) {
    console.error(`     ⚠ Fetch error: ${e.message}`);
    return [];
  }
}

// ─── Mappers ──────────────────────────────────────────────────────────────────

function toStatus(raw: any): string {
  if (raw.event_live === '1') return 'LIVE';
  const s = (raw.event_status ?? '').trim();
  const sl = s.toLowerCase();

  // Football, Basketball & Tennis finished statuses
  if ([
    'finished', 'ft', 'aet', 'pen', 'after et', 'after pen',
    'after over time', 'after extra time', 'aot',
  ].includes(sl)) return 'FINISHED';

  // Case-sensitive Basketball statuses (AllSportsAPI returns them capitalized)
  if (['Finished', 'After Over Time', 'After Extra Time', 'AOT', 'FT', 'AET'].includes(s)) return 'FINISHED';

  if (sl === 'postponed' || s === 'Postponed') return 'POSTPONED';
  if (sl === 'cancelled' || sl === 'canceled') return 'CANCELLED';
  if (sl === 'suspended' || sl === 'interrupted') return 'SUSPENDED';

  // Live statuses (numeric minutes, quarters, halves)
  if (/^\d+$/.test(s) || /^\d+\+\d+$/.test(s)) return 'LIVE';
  if (/^(Q[1-4]|HT|OT)$/.test(s)) return 'LIVE';

  return 'SCHEDULED';
}

function parseScore(result: string, side: 'home' | 'away'): number | null {
  if (!result || result.trim() === '- -' || result.trim() === '') return null;
  const parts = result.split(' - ');
  const val   = side === 'home' ? parts[0] : parts[1];
  const n     = parseInt(val?.trim() ?? '', 10);
  return isNaN(n) ? null : n;
}

function toScheduledAt(raw: any): Date {
  return new Date(`${raw.event_date}T${raw.event_time ?? '00:00'}:00`);
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  const startedAt = new Date();
  console.log(`\n🌱 First Seed — ${startedAt.toISOString()}`);
  console.log(`   Clean mode : ${CLEAN ? '✅ ON' : '❌ OFF'}\n`);

  // 0. Clean si --clean : supprime TOUT (fixtures + compétitions orphelines)
  if (CLEAN) {
    console.log('═══ [0/4] Clean DB ═══');
    const deletedFixtures = await prisma.dsFixture.deleteMany({});
    console.log(`  🗑  ${deletedFixtures.count} fixtures supprimés`);
    // Supprimer les références FK dans public.league_competitions avant de supprimer les compétitions
    await prisma.$executeRaw`DELETE FROM public.league_competitions`;
    const deletedComps = await prisma.dsCompetition.deleteMany({});
    console.log(`  🗑  ${deletedComps.count} compétitions supprimées\n`);
  }

  // 1. Seed sports
  console.log('═══ [1/4] Sports ═══');
  const SPORTS = ['FOOTBALL', 'BASKETBALL', 'TENNIS'] as const;
  for (const sport of SPORTS) {
    await prisma.dsSport.upsert({
      where:  { slug: sport },
      update: {},
      create: { slug: sport },
    });
    console.log(`  ✅ ${sport}`);
  }

  // 2. Seed compétitions + fixtures
  console.log('\n═══ [2/4] Compétitions & Fixtures ═══');

  const competitionsPath = path.resolve(__dirname, '../../../competitions.json');
  const allCompetitions  = JSON.parse(fs.readFileSync(competitionsPath, 'utf8'));

  let totalComps    = 0;
  let totalFixtures = 0;
  const details: Record<string, any> = {};

  for (const sport of SPORTS) {
    const sportSection = allCompetitions[sport];
    if (!sportSection) continue;

    const dbSport = await prisma.dsSport.findUnique({ where: { slug: sport } });
    if (!dbSport) continue;

    const { from, to } = seasonRange(sport);
    details[sport] = { from, to, competitions: [] };

    const comps: any[] = Object.entries(sportSection)
      .filter(([key]) => !key.startsWith('_'))
      .flatMap(([, list]) => list as any[]);

    for (const comp of comps) {
      if (comp.allsports_id === 'TBD_CHECK') {
        console.log(`\n  ⏭  Skip ${comp.name} (ID non configuré)`);
        continue;
      }

      const seasonEnd = comp.season_end ? new Date(`${comp.season_end}T23:59:59Z`) : null;

      const dbComp = await prisma.dsCompetition.upsert({
        where:  { sport_id_external_id: { sport_id: dbSport.id, external_id: comp.allsports_id } },
        update: { name: comp.name, country: comp.country, is_live_tracked: comp.is_live_tracked, season_end: seasonEnd },
        create: {
          sport_id:        dbSport.id,
          external_id:     comp.allsports_id,
          name:            comp.name,
          country:         comp.country ?? null,
          is_live_tracked: comp.is_live_tracked ?? false,
          season_end:      seasonEnd,
        },
      });
      totalComps++;

      console.log(`\n  📋 [${sport}] ${comp.name}  (${from} → ${to})`);

      const fixtures = await fetchFixtures(sport, comp.allsports_id, from, to);
      console.log(`     Fetched : ${fixtures.length} fixtures`);

      let upserted = 0;
      let errors   = 0;

      for (const raw of fixtures) {
        if (!isCurrentSeason(sport, raw.league_season as string | undefined)) continue;
        try {
          const externalId  = String(raw.event_key);
          const status      = toStatus(raw);
          const scheduledAt = toScheduledAt(raw);
          const matchday    = raw.event_round
            ? parseInt(raw.event_round.replace(/\D/g, ''), 10) || null
            : null;

          await prisma.dsFixture.upsert({
            where:  { sport_id_external_id: { sport_id: dbSport.id, external_id: externalId } },
            update: {
              status:       status as any,
              home_score:   parseScore(raw.event_final_result, 'home'),
              away_score:   parseScore(raw.event_final_result, 'away'),
              scheduled_at: scheduledAt,
              home_logo:    raw.event_home_team_logo ?? null,
              away_logo:    raw.event_away_team_logo ?? null,
            },
            create: {
              sport_id:       dbSport.id,
              competition_id: dbComp.id,
              external_id:    externalId,
              home_name:      raw.event_home_team ?? raw.event_first_player ?? '',
              away_name:      raw.event_away_team ?? raw.event_second_player ?? '',
              home_logo:      raw.event_home_team_logo ?? null,
              away_logo:      raw.event_away_team_logo ?? null,
              scheduled_at:   scheduledAt,
              status:         status as any,
              home_score:     parseScore(raw.event_final_result, 'home'),
              away_score:     parseScore(raw.event_final_result, 'away'),
              matchday:       isNaN(matchday!) ? null : matchday,
              round:          raw.event_round ?? null,
            },
          });
          upserted++;
        } catch (e: any) {
          console.error(`     ⚠ Fixture ${raw.event_key}: ${e.message}`);
          errors++;
        }
      }

      totalFixtures += upserted;
      console.log(`     ✅ ${upserted} upserted${errors > 0 ? ` | ⚠ ${errors} errors` : ''}`);
      details[sport].competitions.push({ name: comp.name, fixtures: upserted });

      await new Promise(r => setTimeout(r, 1000));
    }
  }

  // 3. Log horodaté en base
  console.log('\n═══ [3/4] Enregistrement log ═══');
  const log = await prisma.dsSyncLog.create({
    data: {
      type:        'FIRST_SEED',
      executed_at: startedAt,
      competitions: totalComps,
      fixtures:    totalFixtures,
      details,
    },
  });
  console.log(`  📌 Log enregistré : ${log.executed_at.toISOString()} (id: ${log.id})`);

  // 3.5 Purge des fixtures hors-saison (scheduled_at > competition.season_end)
  console.log('\n═══ [3.5/4] Purge hors-saison ═══');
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
  console.log(`  🗑  ${purged} fixtures hors-saison supprimés`);

  // 4. Résumé
  console.log('\n═══ [4/4] Résumé ═══');
  const sportCount = await prisma.dsSport.count();
  const compCount  = await prisma.dsCompetition.count();
  const fixCount   = await prisma.dsFixture.count();
  console.log(`  Sports       : ${sportCount}`);
  console.log(`  Compétitions : ${compCount}`);
  console.log(`  Fixtures     : ${fixCount}`);
  console.log(`\n🎉 First Seed terminé en ${((Date.now() - startedAt.getTime()) / 1000).toFixed(1)}s\n`);
}

main()
  .catch(e => { console.error('Fatal:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
