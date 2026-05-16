/**
 * update-seed.ts — Update Seed (manuel / planifiable)
 *
 * Sync incrémental par sport :
 *   1. Déduit la fenêtre from→to depuis les logs existants
 *   2. Découpe en chunks de 15j max (limite AllSports)
 *   3. 1 requête AllSports par chunk/sport (sans leagueId)
 *   4. Distribue les fixtures aux compétitions trackées par event_league_id
 *   5. Enregistre 1 log UPDATE_SEED par compétition
 *
 * Usage :
 *   pnpm data-service:update-seed
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
import axios from 'axios';
import { PrismaClient } from '@prisma/client-ds';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const prisma = new PrismaClient();

const FOOTBALL_KEY = process.env.ALLSPORTS_FOOTBALL_KEY!;
const OTHER_KEY    = process.env.ALLSPORTS_KEY!;
const BASE_URL     = 'https://apiv2.allsportsapi.com';
const MAX_WINDOW   = 15; // jours max par requête AllSports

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

const SPORT_PATH: Record<string, string> = {
  FOOTBALL:   'football',
  BASKETBALL: 'basketball',
  TENNIS:     'tennis',
};

// ─── Helpers date ─────────────────────────────────────────────────────────────

function toDateStr(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

function diffDays(a: Date, b: Date): number {
  return Math.floor((b.getTime() - a.getTime()) / 86400000);
}

/** Découpe [from, to] en tranches de MAX_WINDOW jours maximum. */
function buildChunks(from: Date, to: Date): Array<{ from: string; to: string }> {
  const chunks: Array<{ from: string; to: string }> = [];
  let cursor = new Date(from);
  while (cursor <= to) {
    const end = new Date(Math.min(addDays(cursor, MAX_WINDOW - 1).getTime(), to.getTime()));
    chunks.push({ from: toDateStr(cursor), to: toDateStr(end) });
    cursor = addDays(end, 1);
  }
  return chunks;
}

// ─── Déduction de la fenêtre depuis les logs ──────────────────────────────────

async function getWindowForSport(sport: string): Promise<{ from: Date; to: Date }> {
  const to = new Date();
  to.setHours(23, 59, 59, 999);

  // 1. Dernier log UPDATE_SEED pour ce sport
  const lastUpdate = await prisma.dsSyncLog.findFirst({
    where:   { type: 'UPDATE_SEED', sport },
    orderBy: { executed_at: 'desc' },
  });

  if (lastUpdate) {
    const from = lastUpdate.to_date ?? lastUpdate.executed_at;
    const days = diffDays(from, to);
    if (days > MAX_WINDOW) {
      console.log(`  ⚠  Fenêtre ${days}j > ${MAX_WINDOW}j pour ${sport} → découpage en ${Math.ceil(days / MAX_WINDOW)} chunks`);
    }
    return { from, to };
  }

  // 2. Fallback : dernier FIRST_SEED (tous sports)
  const firstSeed = await prisma.dsSyncLog.findFirst({
    where:   { type: 'FIRST_SEED' },
    orderBy: { executed_at: 'desc' },
  });

  if (firstSeed) {
    const from = firstSeed.executed_at;
    console.log(`  ℹ  Aucun log UPDATE_SEED pour ${sport}, fallback FIRST_SEED : ${toDateStr(from)}`);
    return { from, to };
  }

  // 3. Dernier recours : today - 14
  const from = addDays(to, -14);
  console.log(`  ℹ  Aucun log pour ${sport}, fenêtre par défaut : ${toDateStr(from)} → ${toDateStr(to)}`);
  return { from, to };
}

// ─── AllSportsAPI ─────────────────────────────────────────────────────────────

async function fetchFixturesBySport(
  sport: string,
  from: string,
  to: string,
): Promise<any[]> {
  const apiKey = sport === 'FOOTBALL' ? FOOTBALL_KEY : OTHER_KEY;
  const url    = `${BASE_URL}/${SPORT_PATH[sport]}/`;
  const params = { met: 'Fixtures', APIkey: apiKey, from, to };

  console.log(`     → GET ${url}?met=Fixtures&from=${from}&to=${to}`);

  try {
    const { data } = await axios.get(url, { params, timeout: 15000 });
    const result = data?.result ?? [];
    return Array.isArray(result) ? result.filter((r: any) => r?.event_key != null) : [];
  } catch (e: any) {
    console.error(`     ⚠ Fetch error: ${e.message}`);
    return [];
  }
}

// ─── Mappers ──────────────────────────────────────────────────────────────────

function toStatus(raw: any): string {
  if (raw.event_live === '1') return 'LIVE';
  const s = (raw.event_status ?? '').toLowerCase();
  if (['finished', 'ft', 'aet', 'pen', 'after et', 'after pen'].includes(s)) return 'FINISHED';
  if (s === 'postponed')                     return 'POSTPONED';
  if (s === 'cancelled' || s === 'canceled') return 'CANCELLED';
  if (s === 'suspended')                     return 'SUSPENDED';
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

// ─── Types pour le récap ──────────────────────────────────────────────────────

interface SportSummary {
  created: number;
  updated: number;
  errors:  number;
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  const startedAt = new Date();
  console.log(`\n🔄 Update Seed — ${startedAt.toISOString()}\n`);

  const SPORTS = ['FOOTBALL', 'BASKETBALL', 'TENNIS'] as const;
  const globalSummary = new Map<string, SportSummary>();

  for (const sport of SPORTS) {
    console.log(`\n══ ${sport} ${'═'.repeat(40 - sport.length)}`);

    const dbSport = await prisma.dsSport.findUnique({ where: { slug: sport } });
    if (!dbSport) {
      console.log('  ⏭  Sport absent de la DB, ignoré');
      continue;
    }

    const { from, to } = await getWindowForSport(sport);
    console.log(`  Fenêtre : ${toDateStr(from)} → ${toDateStr(to)}`);

    const chunks = buildChunks(from, to);
    console.log(`  Chunks  : ${chunks.length}\n`);

    const dbComps = await prisma.dsCompetition.findMany({ where: { sport_id: dbSport.id } });
    const compByExtId = new Map(dbComps.map(c => [c.external_id, c]));

    // Compteurs par competition_id
    const createdByComp = new Map<string, number>();
    const updatedByComp = new Map<string, number>();

    let sportCreated = 0;
    let sportUpdated = 0;
    let sportErrors  = 0;

    for (const chunk of chunks) {
      const fixtures = await fetchFixturesBySport(sport, chunk.from, chunk.to);
      console.log(`  [${chunk.from} → ${chunk.to}] ${fixtures.length} fixtures reçus`);

      let chunkCreated = 0;
      let chunkUpdated = 0;
      let chunkSkipped = 0;
      let chunkErrors  = 0;

      for (const raw of fixtures) {
        const leagueExtId = String(raw.league_key ?? raw.event_league_id ?? raw.league_id ?? '');
        const dbComp = compByExtId.get(leagueExtId);
        if (!dbComp) { chunkSkipped++; continue; }

        // Skip fixtures past the competition's season end
        const scheduledAt = toScheduledAt(raw);
        if ((dbComp as any).season_end && scheduledAt > (dbComp as any).season_end) { chunkSkipped++; continue; }

        if (!isCurrentSeason(sport, (raw as any).league_season)) continue;
        try {
          const externalId  = String(raw.event_key);
          const newStatus   = toStatus(raw);
          const newHomeScore = parseScore(raw.event_final_result, 'home');
          const newAwayScore = parseScore(raw.event_final_result, 'away');
          const scheduledAt = toScheduledAt(raw);
          const matchday    = raw.event_round
            ? parseInt(raw.event_round.replace(/\D/g, ''), 10) || null
            : null;

          // Lire l'état actuel pour détecter les changements
          const existing = await prisma.dsFixture.findUnique({
            where: { sport_id_external_id: { sport_id: dbSport.id, external_id: externalId } },
            select: { status: true, home_score: true, away_score: true },
          });

          await prisma.dsFixture.upsert({
            where:  { sport_id_external_id: { sport_id: dbSport.id, external_id: externalId } },
            update: {
              status:       newStatus as any,
              home_score:   newHomeScore,
              away_score:   newAwayScore,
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
              status:         newStatus as any,
              home_score:     newHomeScore,
              away_score:     newAwayScore,
              matchday:       isNaN(matchday!) ? null : matchday,
              round:          raw.event_round ?? null,
            },
          });

          if (!existing) {
            // Nouveau fixture
            chunkCreated++;
            createdByComp.set(dbComp.id, (createdByComp.get(dbComp.id) ?? 0) + 1);
          } else {
            // Fixture existant — détecter changements significatifs
            const statusChanged = existing.status !== newStatus;
            const scoreChanged  = existing.home_score !== newHomeScore || existing.away_score !== newAwayScore;

            if (statusChanged || scoreChanged) {
              chunkUpdated++;
              updatedByComp.set(dbComp.id, (updatedByComp.get(dbComp.id) ?? 0) + 1);

              const changes: string[] = [];
              if (statusChanged) changes.push(`status: ${existing.status} → ${newStatus}`);
              if (scoreChanged)  changes.push(`score: ${existing.home_score ?? '-'}-${existing.away_score ?? '-'} → ${newHomeScore ?? '-'}-${newAwayScore ?? '-'}`);

              const homeName = raw.event_home_team ?? raw.event_first_player ?? '?';
              const awayName = raw.event_away_team ?? raw.event_second_player ?? '?';
              console.log(`     📝 [${dbComp.name}] ${homeName} vs ${awayName} (${raw.event_date}) — ${changes.join(' | ')}`);
            }
          }
        } catch (e: any) {
          console.error(`     ⚠ Fixture ${raw.event_key}: ${e.message}`);
          chunkErrors++;
        }
      }

      sportCreated += chunkCreated;
      sportUpdated += chunkUpdated;
      sportErrors  += chunkErrors;

      console.log(`           ✅ +${chunkCreated} créés | 🔄 ${chunkUpdated} modifiés | ⏭ ${chunkSkipped} hors-scope${chunkErrors > 0 ? ` | ⚠ ${chunkErrors} errors` : ''}`);

      await new Promise(r => setTimeout(r, 1000));
    }

    // Logs par compétition
    for (const dbComp of dbComps) {
      const created = createdByComp.get(dbComp.id) ?? 0;
      const updated = updatedByComp.get(dbComp.id) ?? 0;
      const total   = created + updated;

      await prisma.dsSyncLog.create({
        data: {
          type:           'UPDATE_SEED',
          sport,
          competition_id: dbComp.id,
          from_date:      from,
          to_date:        to,
          executed_at:    startedAt,
          competitions:   1,
          fixtures:       total,
          details:        total > 0 ? { created, updated } : undefined,
        },
      });
    }

    // Récap sport
    console.log(`\n  ┌─ Récap ${sport}`);
    console.log(`  │  +${sportCreated} créés  |  🔄 ${sportUpdated} modifiés  |  ${sportErrors > 0 ? `⚠ ${sportErrors} errors` : '✅ 0 error'}`);

    // Détail par compétition (seulement celles avec activité)
    for (const dbComp of dbComps) {
      const c = createdByComp.get(dbComp.id) ?? 0;
      const u = updatedByComp.get(dbComp.id) ?? 0;
      if (c + u > 0) {
        console.log(`  │  • ${dbComp.name.padEnd(30)} +${c} créés  🔄 ${u} modifiés`);
      }
    }
    console.log(`  └${'─'.repeat(45)}`);

    globalSummary.set(sport, { created: sportCreated, updated: sportUpdated, errors: sportErrors });
  }

  // ─── Purge des fixtures hors-saison ───────────────────────────────────────
  console.log('\n═══ Purge hors-saison ═══');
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
  console.log(`  🗑  ${purged} fixture(s) hors-saison supprimé(s)`);

  // ─── Tableau récapitulatif global ─────────────────────────────────────────
  const elapsed = ((Date.now() - startedAt.getTime()) / 1000).toFixed(1);
  console.log('\n┌──────────────┬──────────┬──────────┬─────────┐');
  console.log('│ Sport        │  Créés   │ Modifiés │ Erreurs │');
  console.log('├──────────────┼──────────┼──────────┼─────────┤');
  for (const [sport, s] of globalSummary) {
    console.log(`│ ${sport.padEnd(12)} │ ${String(s.created).padStart(8)} │ ${String(s.updated).padStart(8)} │ ${String(s.errors).padStart(7)} │`);
  }
  console.log('└──────────────┴──────────┴──────────┴─────────┘');
  console.log(`\n🎉 Update Seed terminé en ${elapsed}s\n`);
}

main()
  .catch(e => { console.error('Fatal:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
