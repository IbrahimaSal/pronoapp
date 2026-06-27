import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Get all sports
  const sports = await prisma.sports.findMany();
  const sportMap = Object.fromEntries(sports.map((s) => [s.slug, s.id]));

  console.log('Sports found:', Object.keys(sportMap));

  const competitions = [
    // Football
    { sportSlug: 'football', name: 'Ligue 1', slug: 'ligue-1', country: 'France', type: 'LEAGUE' as const },
    { sportSlug: 'football', name: 'Premier League', slug: 'premier-league', country: 'England', type: 'LEAGUE' as const },
    { sportSlug: 'football', name: 'La Liga', slug: 'la-liga', country: 'Spain', type: 'LEAGUE' as const },
    { sportSlug: 'football', name: 'Serie A', slug: 'serie-a', country: 'Italy', type: 'LEAGUE' as const },
    { sportSlug: 'football', name: 'Bundesliga', slug: 'bundesliga', country: 'Germany', type: 'LEAGUE' as const },
    { sportSlug: 'football', name: 'Champions League', slug: 'champions-league', country: null, type: 'TOURNAMENT' as const },

    // Basketball
    { sportSlug: 'basketball', name: 'NBA', slug: 'nba', country: 'USA', type: 'LEAGUE' as const },
    { sportSlug: 'basketball', name: 'Euroleague', slug: 'euroleague', country: null, type: 'LEAGUE' as const },

    // Tennis
    { sportSlug: 'tennis', name: 'Roland Garros', slug: 'roland-garros', country: 'France', type: 'TOURNAMENT' as const },
    { sportSlug: 'tennis', name: 'Wimbledon', slug: 'wimbledon', country: 'England', type: 'TOURNAMENT' as const },
    { sportSlug: 'tennis', name: 'US Open', slug: 'us-open-tennis', country: 'USA', type: 'TOURNAMENT' as const },
    { sportSlug: 'tennis', name: 'Australian Open', slug: 'australian-open', country: 'Australia', type: 'TOURNAMENT' as const },

    // Rugby
    { sportSlug: 'rugby', name: 'Top 14', slug: 'top-14', country: 'France', type: 'LEAGUE' as const },
    { sportSlug: 'rugby', name: 'Six Nations', slug: 'six-nations', country: null, type: 'TOURNAMENT' as const },
    { sportSlug: 'rugby', name: 'Premiership', slug: 'premiership-rugby', country: 'England', type: 'LEAGUE' as const },

    // UFC
    { sportSlug: 'ufc', name: 'UFC', slug: 'ufc-main', country: 'USA', type: 'EVENT_CARD' as const },

    // Boxing
    { sportSlug: 'boxing', name: 'World Boxing', slug: 'world-boxing', country: null, type: 'EVENT_CARD' as const },
  ];

  for (const comp of competitions) {
    const sportId = sportMap[comp.sportSlug];
    if (!sportId) {
      console.log(`  Skipping ${comp.name} - sport "${comp.sportSlug}" not found`);
      continue;
    }

    const created = await prisma.competitions.upsert({
      where: { slug: comp.slug },
      update: {},
      create: {
        sport_id: sportId,
        name: comp.name,
        slug: comp.slug,
        country: comp.country,
        type: comp.type,
        is_active: true,
      },
    });
    console.log(`  Competition: ${created.name} (${created.id})`);

    // Create active season for each competition
    const seasonName = comp.type === 'LEAGUE' ? '2025-2026' : '2026';
    const startDate = comp.type === 'LEAGUE' ? new Date('2025-08-01') : new Date('2026-01-01');
    const endDate = comp.type === 'LEAGUE' ? new Date('2026-06-30') : new Date('2026-12-31');

    await prisma.seasons.upsert({
      where: {
        competition_id_name: { competition_id: created.id, name: seasonName },
      },
      update: {},
      create: {
        competition_id: created.id,
        name: seasonName,
        start_date: startDate,
        end_date: endDate,
        is_active: true,
      },
    });
    console.log(`    Season: ${seasonName}`);
  }

  console.log('\nDone! Competitions and seasons seeded.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
