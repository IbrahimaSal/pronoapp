/**
 * Mapping FIFA TLA (3-letter code) → ISO 3166-1 alpha-2 for flagcdn.com.
 * Covers WC 2026 (48 teams), EC 2024, and all national teams in the 12 Tier One competitions.
 *
 * Special cases documented:
 *   UK nations : ENG/SCO/WAL/NIR use sub-national codes (gb-eng, gb-sct, gb-wls, gb-nir)
 *   Kosovo     : KOS → xk (unofficial but recognised by flagcdn)
 *   Iran       : TLA = IRI (FIFA), ISO2 = ir
 *   Germany    : TLA = GER, ISO2 = de
 *   Switzerland: TLA = SUI, ISO2 = ch
 *   Netherlands: TLA = NED, ISO2 = nl
 *   Denmark    : TLA = DEN, ISO2 = dk
 *   Portugal   : TLA = POR, ISO2 = pt
 *   Chile      : TLA = CHI, ISO2 = cl
 */
export const NATIONAL_TEAM_FLAGS: Record<string, string> = {
  // ── UEFA ──────────────────────────────────────────────────────────────────
  FRA: 'fr',
  GER: 'de',
  ESP: 'es',
  POR: 'pt',
  NED: 'nl',
  BEL: 'be',
  ITA: 'it',
  ENG: 'gb-eng',
  SUI: 'ch',
  POL: 'pl',
  CRO: 'hr',
  DEN: 'dk',
  SER: 'rs',
  UKR: 'ua',
  AUT: 'at',
  TUR: 'tr',
  SCO: 'gb-sct',
  WAL: 'gb-wls',
  NIR: 'gb-nir',
  NOR: 'no',
  CZE: 'cz',
  HUN: 'hu',
  ROM: 'ro',
  SLO: 'si',  // Slovénie (code IOC/UEFA parfois utilisé par football-data)
  SVK: 'sk',  // Slovaquie
  GRE: 'gr',
  GEO: 'ge',
  ALB: 'al',
  KOS: 'xk',
  SVN: 'si',  // Slovénie (code FIFA officiel — doublon intentionnel avec SLO)
  BOS: 'ba',
  BIH: 'ba',  // Bosnia-Herzegovina (code FIFA utilisé par football-data)
  MNE: 'me',
  MDA: 'md',
  ARM: 'am',
  AZE: 'az',
  ISR: 'il',
  BUL: 'bg',
  LUX: 'lu',
  ISL: 'is',
  IRL: 'ie',
  FIN: 'fi',
  SWE: 'se',
  RUS: 'ru',
  BLR: 'by',
  MKD: 'mk',
  LTU: 'lt',
  LVA: 'lv',
  EST: 'ee',
  GIB: 'gi',
  MLT: 'mt',
  AND: 'ad',
  SMR: 'sm',
  LIE: 'li',
  FRO: 'fo',

  // ── CONMEBOL ──────────────────────────────────────────────────────────────
  BRA: 'br',
  ARG: 'ar',
  URU: 'uy',
  COL: 'co',
  ECU: 'ec',
  PER: 'pe',
  VEN: 've',
  CHI: 'cl',
  PAR: 'py',
  BOL: 'bo',

  // ── CONCACAF ──────────────────────────────────────────────────────────────
  USA: 'us',
  MEX: 'mx',
  CAN: 'ca',
  PAN: 'pa',
  CRC: 'cr',
  HON: 'hn',
  JAM: 'jm',
  GTM: 'gt',
  CUB: 'cu',
  TTO: 'tt',
  SLV: 'sv',
  NCA: 'ni',
  HAI: 'ht',
  GUY: 'gy',
  DOM: 'do',
  PUR: 'pr',
  CUW: 'cw',  // Curaçao
  ATG: 'ag',  // Antigua and Barbuda
  GRN: 'gd',  // Grenada
  SKN: 'kn',  // Saint Kitts and Nevis
  LCA: 'lc',  // Saint Lucia
  SUR: 'sr',  // Suriname

  // ── CAF ───────────────────────────────────────────────────────────────────
  MAR: 'ma',
  SEN: 'sn',
  NGA: 'ng',
  CMR: 'cm',
  CPV: 'cv',  // Cape Verde Islands
  EGY: 'eg',
  CIV: 'ci',
  GHA: 'gh',
  TUN: 'tn',
  ALG: 'dz',
  MLI: 'ml',
  BEN: 'bj',
  ANG: 'ao',
  MOZ: 'mz',
  ZAM: 'zm',
  ZIM: 'zw',
  UGA: 'ug',
  KEN: 'ke',
  TAN: 'tz',
  ETH: 'et',
  GAB: 'ga',
  GUI: 'gn',
  RSA: 'za',
  BFA: 'bf',
  NER: 'ne',
  COD: 'cd',
  COG: 'cg',
  SLE: 'sl',
  LBY: 'ly',
  SOM: 'so',
  SUD: 'sd',
  NAM: 'na',
  BOT: 'bw',
  MAD: 'mg',

  // ── AFC ───────────────────────────────────────────────────────────────────
  JPN: 'jp',
  KOR: 'kr',
  AUS: 'au',
  SAU: 'sa',
  IRI: 'ir',
  IRQ: 'iq',
  QAT: 'qa',
  JOR: 'jo',
  UAE: 'ae',
  CHN: 'cn',
  IND: 'in',
  PAK: 'pk',
  PHI: 'ph',
  THA: 'th',
  MYA: 'mm',
  MAL: 'my',
  SGP: 'sg',
  VIE: 'vn',
  IDN: 'id',
  OMA: 'om',
  KUW: 'kw',
  BHR: 'bh',
  YEM: 'ye',
  LBN: 'lb',
  SYR: 'sy',
  PAL: 'ps',
  AFG: 'af',
  UZB: 'uz',
  KAZ: 'kz',
  TJK: 'tj',
  KGZ: 'kg',
  TKM: 'tm',

  // ── OFC ───────────────────────────────────────────────────────────────────
  NZL: 'nz',
  PNG: 'pg',
  SOL: 'sb',
  VAN: 'vu',
  FIJ: 'fj',
};

const FLAGCDN_BASE = 'https://flagcdn.com/w40';

/**
 * Returns the flagcdn.com PNG URL for a national team TLA,
 * or null if the TLA is not in the mapping (i.e. it's a club team).
 */
export function nationalTeamFlagUrl(tla: string | null | undefined): string | null {
  if (!tla) return null;
  const iso2 = NATIONAL_TEAM_FLAGS[tla.toUpperCase()];
  return iso2 ? `${FLAGCDN_BASE}/${iso2}.png` : null;
}
