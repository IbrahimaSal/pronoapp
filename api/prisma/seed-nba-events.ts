import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const NBA_TEAMS = [
  { name: 'Los Angeles Lakers', short: 'LAL' },
  { name: 'Boston Celtics', short: 'BOS' },
  { name: 'Golden State Warriors', short: 'GSW' },
  { name: 'Milwaukee Bucks', short: 'MIL' },
  { name: 'Denver Nuggets', short: 'DEN' },
  { name: 'Miami Heat', short: 'MIA' },
  { name: 'Philadelphia 76ers', short: 'PHI' },
  { name: 'Phoenix Suns', short: 'PHX' },
  { name: 'Dallas Mavericks', short: 'DAL' },
  { name: 'New York Knicks', short: 'NYK' },
  { name: 'LA Clippers', short: 'LAC' },
  { name: 'Brooklyn Nets', short: 'BKN' },
  { name: 'Chicago Bulls', short: 'CHI' },
  { name: 'Toronto Raptors', short: 'TOR' },
  { name: 'Memphis Grizzlies', short: 'MEM' },
  { name: 'Minnesota Timberwolves', short: 'MIN' },
];

// Matchups: pairs of team indices for 12 games over 3 days
const MATCHUPS = [
  // Day 1 (today+1)
  [0, 1],   // Lakers vs Celtics
  [2, 3],   // Warriors vs Bucks
  [4, 5],   // Nuggets vs Heat
  [6, 7],   // 76ers vs Suns
  // Day 2 (today+2)
  [8, 9],   // Mavericks vs Knicks
  [10, 11], // Clippers vs Nets
  [12, 13], // Bulls vs Raptors
  [14, 15], // Grizzlies vs Timberwolves
  // Day 3 (today+3)
  [0, 4],   // Lakers vs Nuggets
  [1, 2],   // Celtics vs Warriors
  [5, 8],   // Heat vs Mavericks
  [3, 9],   // Bucks vs Knicks
];

async function main() {
  // 1. Find basketball sport
  const basketball = await prisma.sports.findUnique({ where: { slug: 'basketball' } });
  if (!basketball) {
    console.error('Sport "basketball" not found. Run seed-sports first.');
    process.exit(1);
  }
  console.log(`Sport: ${basketball.name} (${basketball.id})`);

  // 2. Find NBA competition + season
  const nbaComp = await prisma.competitions.findUnique({ where: { slug: 'nba' } });
  if (!nbaComp) {
    console.error('Competition "nba" not found. Run seed-competitions first.');
    process.exit(1);
  }
  console.log(`Competition: ${nbaComp.name} (${nbaComp.id})`);

  const nbaSeason = await prisma.seasons.findFirst({
    where: { competition_id: nbaComp.id, is_active: true },
  });
  if (!nbaSeason) {
    console.error('No active NBA season found.');
    process.exit(1);
  }
  console.log(`Season: ${nbaSeason.name} (${nbaSeason.id})`);

  // 3. Upsert NBA teams as competitors
  const teamIds: string[] = [];
  for (const team of NBA_TEAMS) {
    const competitor = await prisma.competitors.upsert({
      where: {
        sport_id_external_id: {
          sport_id: basketball.id,
          external_id: `nba-${team.short.toLowerCase()}`,
        },
      },
      update: {},
      create: {
        sport_id: basketball.id,
        name: team.name,
        short_name: team.short,
        type: 'TEAM',
        external_id: `nba-${team.short.toLowerCase()}`,
      },
    });
    teamIds.push(competitor.id);
    console.log(`  Team: ${competitor.name} (${competitor.id})`);
  }

  // 4. Create events for the next 3 days
  // NBA game times in CET: 01:00, 01:30, 02:00, 03:00 (= US evening)
  const gameTimes = [1, 1.5, 2, 3]; // hours CET
  const now = new Date();
  let created = 0;

  for (let i = 0; i < MATCHUPS.length; i++) {
    const [homeIdx, awayIdx] = MATCHUPS[i];
    const dayOffset = Math.floor(i / 4) + 1; // day 1, 2, or 3
    const timeIdx = i % 4;

    const startsAt = new Date(now);
    startsAt.setDate(startsAt.getDate() + dayOffset);
    startsAt.setHours(gameTimes[timeIdx], gameTimes[timeIdx] % 1 === 0 ? 0 : 30, 0, 0);

    const externalId = `nba-seed-${NBA_TEAMS[homeIdx].short}-${NBA_TEAMS[awayIdx].short}-${dayOffset}`;

    // Check if event already exists
    const existing = await prisma.events.findFirst({
      where: { external_id: externalId },
    });
    if (existing) {
      console.log(`  Skipping (exists): ${NBA_TEAMS[homeIdx].short} vs ${NBA_TEAMS[awayIdx].short}`);
      continue;
    }

    const event = await prisma.events.create({
      data: {
        season_id: nbaSeason.id,
        competition_id: nbaComp.id,
        home_competitor_id: teamIds[homeIdx],
        away_competitor_id: teamIds[awayIdx],
        starts_at: startsAt,
        status: 'SCHEDULED',
        matchday: dayOffset,
        odds: {
          homeWin: +(1.5 + Math.random() * 2).toFixed(2),
          awayWin: +(1.5 + Math.random() * 2).toFixed(2),
        },
        external_id: externalId,
      },
    });
    created++;
    console.log(
      `  Event: ${NBA_TEAMS[homeIdx].name} vs ${NBA_TEAMS[awayIdx].name} — ${startsAt.toISOString()} (${event.id})`,
    );
  }

  console.log(`\nDone! Created ${created} NBA events.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
