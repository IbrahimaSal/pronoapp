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

// Football: saison démarre en août (7) → avant août, on est dans l'ancienne saison
const FY = M < 7 ? Y - 1 : Y;
const FS = `${FY}-${FY + 1}`;  // ex: "2025-2026" de jan à juil 2026

// Basketball/Rugby: saison démarre en oct (9) → avant oct, on est dans l'ancienne saison
const BY = M < 9 ? Y - 1 : Y;
const BS = `${BY}-${BY + 1}`;  // ex: "2025-2026" de jan à sep 2026

// Tennis: saison calendaire (jan-nov), même année
const TY = Y;

export const SEED_COMPETITIONS: CompetitionSeed[] = [

  // ════════════════════════════════════════════════════════════════
  // FOOTBALL — Division 1 (Big 5) + Coupes continentales + Nationales
  // IDs API-Sports : v3.football.api-sports.io
  // ════════════════════════════════════════════════════════════════

  // -- Ligues nationales (division 1) --
  { sportSlug: 'football', name: 'Ligue 1',        slug: 'ligue-1',        seasonName: FS, seasonStart: new Date(`${FY}-08-01`), seasonEnd: new Date(`${FY+1}-05-31`) },
  { sportSlug: 'football', name: 'Premier League',  slug: 'premier-league', seasonName: FS, seasonStart: new Date(`${FY}-08-01`), seasonEnd: new Date(`${FY+1}-05-31`) },
  { sportSlug: 'football', name: 'La Liga',         slug: 'la-liga',        seasonName: FS, seasonStart: new Date(`${FY}-08-01`), seasonEnd: new Date(`${FY+1}-06-30`) },
  { sportSlug: 'football', name: 'Serie A',         slug: 'serie-a',        seasonName: FS, seasonStart: new Date(`${FY}-08-01`), seasonEnd: new Date(`${FY+1}-06-30`) },
  { sportSlug: 'football', name: 'Bundesliga',      slug: 'bundesliga',     seasonName: FS, seasonStart: new Date(`${FY}-08-01`), seasonEnd: new Date(`${FY+1}-05-31`) },

  // -- Coupes continentales --
  { sportSlug: 'football', name: 'Champions League',   slug: 'champions-league',   seasonName: FS, seasonStart: new Date(`${FY}-09-01`), seasonEnd: new Date(`${FY+1}-06-30`) },
  { sportSlug: 'football', name: 'Europa League',      slug: 'europa-league',      seasonName: FS, seasonStart: new Date(`${FY}-09-01`), seasonEnd: new Date(`${FY+1}-05-31`) },
  { sportSlug: 'football', name: 'Conference League',  slug: 'conference-league',  seasonName: FS, seasonStart: new Date(`${FY}-09-01`), seasonEnd: new Date(`${FY+1}-05-31`) },

  // -- Coupes nationales --
  { sportSlug: 'football', name: 'Coupe de France', slug: 'coupe-de-france', seasonName: FS, seasonStart: new Date(`${FY}-09-01`), seasonEnd: new Date(`${FY+1}-05-31`) },
  { sportSlug: 'football', name: 'FA Cup',          slug: 'fa-cup',          seasonName: FS, seasonStart: new Date(`${FY}-11-01`), seasonEnd: new Date(`${FY+1}-05-31`) },
  { sportSlug: 'football', name: 'Copa del Rey',    slug: 'copa-del-rey',    seasonName: FS, seasonStart: new Date(`${FY}-10-01`), seasonEnd: new Date(`${FY+1}-04-30`) },
  { sportSlug: 'football', name: 'Coppa Italia',    slug: 'coppa-italia',    seasonName: FS, seasonStart: new Date(`${FY}-08-01`), seasonEnd: new Date(`${FY+1}-05-31`) },
  { sportSlug: 'football', name: 'DFB-Pokal',       slug: 'dfb-pokal',       seasonName: FS, seasonStart: new Date(`${FY}-08-01`), seasonEnd: new Date(`${FY+1}-06-30`) },

  // ════════════════════════════════════════════════════════════════
  // BASKETBALL — NBA uniquement
  // API-Sports : v1.basketball.api-sports.io, league_id=12
  // ════════════════════════════════════════════════════════════════
  { sportSlug: 'basketball', name: 'NBA', slug: 'nba', seasonName: BS, seasonStart: new Date(`${BY}-10-01`), seasonEnd: new Date(`${BY+1}-06-30`) },

  // ════════════════════════════════════════════════════════════════
  // TENNIS — ATP Tour uniquement
  // TheSportsDB free, league_id=429
  // ════════════════════════════════════════════════════════════════
  { sportSlug: 'tennis', name: 'ATP Tour', slug: 'atp-tour', seasonName: `${TY}`, seasonStart: new Date(`${TY}-01-01`), seasonEnd: new Date(`${TY}-11-30`) },

  // ════════════════════════════════════════════════════════════════
  // RUGBY — Division 1 + Coupes continentales (même logique que foot)
  // API-Sports : v1.rugby.api-sports.io
  // ⚠ IDs à vérifier via GET /api/admin/sync/status après un test
  // ════════════════════════════════════════════════════════════════

  // -- Ligues nationales (division 1) --
  { sportSlug: 'rugby', name: 'Top 14',              slug: 'top-14',      seasonName: BS, seasonStart: new Date(`${BY}-09-01`), seasonEnd: new Date(`${BY+1}-06-30`) },
  { sportSlug: 'rugby', name: 'Gallagher Premiership',slug: 'premiership', seasonName: BS, seasonStart: new Date(`${BY}-09-01`), seasonEnd: new Date(`${BY+1}-06-30`) },
  { sportSlug: 'rugby', name: 'United Rugby Championship', slug: 'urc',   seasonName: BS, seasonStart: new Date(`${BY}-09-01`), seasonEnd: new Date(`${BY+1}-06-30`) },

  // -- Coupes continentales --
  { sportSlug: 'rugby', name: 'Champions Cup',  slug: 'champions-cup',  seasonName: BS, seasonStart: new Date(`${BY}-12-01`), seasonEnd: new Date(`${BY+1}-05-31`) },
  { sportSlug: 'rugby', name: 'Challenge Cup',  slug: 'challenge-cup',  seasonName: BS, seasonStart: new Date(`${BY}-12-01`), seasonEnd: new Date(`${BY+1}-05-31`) },
];
