export interface CompetitionSeed {
  sportSlug: string;
  name: string;
  slug: string;
  seasonName: string;
  seasonStart: Date;
  seasonEnd: Date;
}

const Y = new Date().getFullYear();
const M = new Date().getMonth(); // 0=Jan

// Football: saison démarre en août → avant août, on est dans l'ancienne saison
const FY = M < 7 ? Y - 1 : Y;
const FS = `${FY}-${FY + 1}`;

// Basketball: saison démarre en oct → avant oct, on est dans l'ancienne saison
const BY = M < 9 ? Y - 1 : Y;
const BS = `${BY}-${BY + 1}`;

// Tennis: saison calendaire (jan-nov)
const TY = Y;

export const SEED_COMPETITIONS: CompetitionSeed[] = [

  // ══════════════════════════════════════════════════════════════════════
  // FOOTBALL — Grands tournois internationaux
  // ══════════════════════════════════════════════════════════════════════
  { sportSlug: 'football', name: 'FIFA World Cup',          slug: 'fifa-world-cup',          seasonName: `${Y}`, seasonStart: new Date(`${Y}-06-01`),   seasonEnd: new Date(`${Y}-07-31`) },
  { sportSlug: 'football', name: 'FIFA Club World Cup',     slug: 'fifa-club-world-cup',     seasonName: `${Y}`, seasonStart: new Date(`${Y}-06-01`),   seasonEnd: new Date(`${Y}-07-31`) },
  { sportSlug: 'football', name: 'UEFA Euro',               slug: 'uefa-euro',               seasonName: `${Y}`, seasonStart: new Date(`${Y}-06-01`),   seasonEnd: new Date(`${Y}-07-31`) },
  { sportSlug: 'football', name: 'UEFA Nations League',     slug: 'uefa-nations-league',     seasonName: FS,     seasonStart: new Date(`${FY}-09-01`),   seasonEnd: new Date(`${FY+1}-06-30`) },
  { sportSlug: 'football', name: 'UEFA Super Cup',          slug: 'uefa-super-cup',          seasonName: `${Y}`, seasonStart: new Date(`${Y}-08-01`),   seasonEnd: new Date(`${Y}-09-01`) },
  { sportSlug: 'football', name: 'Copa América',            slug: 'copa-america',            seasonName: `${Y}`, seasonStart: new Date(`${Y}-06-01`),   seasonEnd: new Date(`${Y}-07-31`) },
  { sportSlug: 'football', name: 'AFCON',                   slug: 'afcon',                   seasonName: `${Y}`, seasonStart: new Date(`${Y}-01-01`),   seasonEnd: new Date(`${Y}-02-28`) },
  { sportSlug: 'football', name: 'AFC Asian Cup',           slug: 'afc-asian-cup',           seasonName: `${Y}`, seasonStart: new Date(`${Y}-01-01`),   seasonEnd: new Date(`${Y}-02-28`) },
  { sportSlug: 'football', name: 'CONCACAF Gold Cup',       slug: 'concacaf-gold-cup',       seasonName: `${Y}`, seasonStart: new Date(`${Y}-06-01`),   seasonEnd: new Date(`${Y}-08-31`) },

  // ══════════════════════════════════════════════════════════════════════
  // FOOTBALL — Coupes UEFA
  // ══════════════════════════════════════════════════════════════════════
  { sportSlug: 'football', name: 'Champions League',        slug: 'champions-league',        seasonName: FS, seasonStart: new Date(`${FY}-09-01`), seasonEnd: new Date(`${FY+1}-06-30`) },
  { sportSlug: 'football', name: 'Europa League',           slug: 'europa-league',           seasonName: FS, seasonStart: new Date(`${FY}-09-01`), seasonEnd: new Date(`${FY+1}-05-31`) },
  { sportSlug: 'football', name: 'Conference League',       slug: 'conference-league',       seasonName: FS, seasonStart: new Date(`${FY}-09-01`), seasonEnd: new Date(`${FY+1}-05-31`) },

  // ══════════════════════════════════════════════════════════════════════
  // FOOTBALL — Big 5 : championnats + coupes nationales
  // ══════════════════════════════════════════════════════════════════════
  { sportSlug: 'football', name: 'Premier League',          slug: 'premier-league',          seasonName: FS, seasonStart: new Date(`${FY}-08-01`), seasonEnd: new Date(`${FY+1}-05-31`) },
  { sportSlug: 'football', name: 'FA Cup',                  slug: 'fa-cup',                  seasonName: FS, seasonStart: new Date(`${FY}-11-01`), seasonEnd: new Date(`${FY+1}-05-31`) },
  { sportSlug: 'football', name: 'EFL Cup',                 slug: 'efl-cup',                 seasonName: FS, seasonStart: new Date(`${FY}-08-01`), seasonEnd: new Date(`${FY+1}-03-31`) },
  { sportSlug: 'football', name: 'La Liga',                 slug: 'la-liga',                 seasonName: FS, seasonStart: new Date(`${FY}-08-01`), seasonEnd: new Date(`${FY+1}-06-30`) },
  { sportSlug: 'football', name: 'Copa del Rey',            slug: 'copa-del-rey',            seasonName: FS, seasonStart: new Date(`${FY}-10-01`), seasonEnd: new Date(`${FY+1}-04-30`) },
  { sportSlug: 'football', name: 'Bundesliga',              slug: 'bundesliga',              seasonName: FS, seasonStart: new Date(`${FY}-08-01`), seasonEnd: new Date(`${FY+1}-05-31`) },
  { sportSlug: 'football', name: 'DFB-Pokal',               slug: 'dfb-pokal',               seasonName: FS, seasonStart: new Date(`${FY}-08-01`), seasonEnd: new Date(`${FY+1}-06-30`) },
  { sportSlug: 'football', name: 'Serie A',                 slug: 'serie-a',                 seasonName: FS, seasonStart: new Date(`${FY}-08-01`), seasonEnd: new Date(`${FY+1}-06-30`) },
  { sportSlug: 'football', name: 'Coppa Italia',            slug: 'coppa-italia',            seasonName: FS, seasonStart: new Date(`${FY}-08-01`), seasonEnd: new Date(`${FY+1}-05-31`) },
  { sportSlug: 'football', name: 'Ligue 1',                 slug: 'ligue-1',                 seasonName: FS, seasonStart: new Date(`${FY}-08-01`), seasonEnd: new Date(`${FY+1}-05-31`) },
  { sportSlug: 'football', name: 'Coupe de France',         slug: 'coupe-de-france',         seasonName: FS, seasonStart: new Date(`${FY}-09-01`), seasonEnd: new Date(`${FY+1}-05-31`) },

  // ══════════════════════════════════════════════════════════════════════
  // FOOTBALL — Coupes continentales
  // ══════════════════════════════════════════════════════════════════════
  { sportSlug: 'football', name: 'Copa Libertadores',       slug: 'copa-libertadores',       seasonName: `${Y}`, seasonStart: new Date(`${Y}-02-01`), seasonEnd: new Date(`${Y}-12-31`) },
  { sportSlug: 'football', name: 'Copa Sudamericana',       slug: 'copa-sudamericana',       seasonName: `${Y}`, seasonStart: new Date(`${Y}-02-01`), seasonEnd: new Date(`${Y}-12-15`) },
  { sportSlug: 'football', name: 'CAF Champions League',    slug: 'caf-champions-league',    seasonName: FS,     seasonStart: new Date(`${FY}-09-01`), seasonEnd: new Date(`${FY+1}-06-30`) },
  { sportSlug: 'football', name: 'AFC Champions League',    slug: 'afc-champions-league',    seasonName: FS,     seasonStart: new Date(`${FY}-09-01`), seasonEnd: new Date(`${FY+1}-06-30`) },

  // ══════════════════════════════════════════════════════════════════════
  // BASKETBALL — NBA uniquement
  // ══════════════════════════════════════════════════════════════════════
  { sportSlug: 'basketball', name: 'NBA', slug: 'nba', seasonName: BS, seasonStart: new Date(`${BY}-10-01`), seasonEnd: new Date(`${BY+1}-06-30`) },

  // ══════════════════════════════════════════════════════════════════════
  // TENNIS — 4 Grand Chelems + 9 Masters 1000
  // ══════════════════════════════════════════════════════════════════════
  { sportSlug: 'tennis', name: 'Australian Open',                     slug: 'australian-open',                     seasonName: `${TY}`, seasonStart: new Date(`${TY}-01-10`), seasonEnd: new Date(`${TY}-02-01`) },
  { sportSlug: 'tennis', name: 'Roland Garros',                       slug: 'roland-garros',                       seasonName: `${TY}`, seasonStart: new Date(`${TY}-05-20`), seasonEnd: new Date(`${TY}-06-15`) },
  { sportSlug: 'tennis', name: 'Wimbledon',                           slug: 'wimbledon',                           seasonName: `${TY}`, seasonStart: new Date(`${TY}-06-28`), seasonEnd: new Date(`${TY}-07-20`) },
  { sportSlug: 'tennis', name: 'US Open',                             slug: 'us-open',                             seasonName: `${TY}`, seasonStart: new Date(`${TY}-08-25`), seasonEnd: new Date(`${TY}-09-15`) },
  { sportSlug: 'tennis', name: 'Indian Wells Masters',                slug: 'indian-wells-masters',                seasonName: `${TY}`, seasonStart: new Date(`${TY}-03-05`), seasonEnd: new Date(`${TY}-03-20`) },
  { sportSlug: 'tennis', name: 'Miami Open',                          slug: 'miami-open',                          seasonName: `${TY}`, seasonStart: new Date(`${TY}-03-22`), seasonEnd: new Date(`${TY}-04-10`) },
  { sportSlug: 'tennis', name: 'Monte-Carlo Masters',                 slug: 'monte-carlo-masters',                 seasonName: `${TY}`, seasonStart: new Date(`${TY}-04-07`), seasonEnd: new Date(`${TY}-04-20`) },
  { sportSlug: 'tennis', name: 'Madrid Open',                         slug: 'madrid-open',                         seasonName: `${TY}`, seasonStart: new Date(`${TY}-04-25`), seasonEnd: new Date(`${TY}-05-11`) },
  { sportSlug: 'tennis', name: 'Italian Open',                        slug: 'italian-open',                        seasonName: `${TY}`, seasonStart: new Date(`${TY}-05-10`), seasonEnd: new Date(`${TY}-05-25`) },
  { sportSlug: 'tennis', name: 'Canadian Open',                       slug: 'canadian-open',                       seasonName: `${TY}`, seasonStart: new Date(`${TY}-08-05`), seasonEnd: new Date(`${TY}-08-20`) },
  { sportSlug: 'tennis', name: 'Western & Southern Open (Cincinnati)', slug: 'western-southern-open',              seasonName: `${TY}`, seasonStart: new Date(`${TY}-08-16`), seasonEnd: new Date(`${TY}-08-28`) },
  { sportSlug: 'tennis', name: 'Shanghai Masters',                    slug: 'shanghai-masters',                    seasonName: `${TY}`, seasonStart: new Date(`${TY}-10-05`), seasonEnd: new Date(`${TY}-10-18`) },
  { sportSlug: 'tennis', name: 'Rolex Paris Masters',                 slug: 'rolex-paris-masters',                 seasonName: `${TY}`, seasonStart: new Date(`${TY}-10-28`), seasonEnd: new Date(`${TY}-11-10`) },
];
