# PronoApp — Atomic Design Specifications

> Version : 1.0 — 2026-05-31  
> Architecture : 3 niveaux (Atoms → Molecules → Organisms)  
> Dépendance : US-021 implémente cette spec

---

## Structure de dossiers cible

```
mobile/src/
  theme/
    colors.ts
    typography.ts
    spacing.ts
    index.ts
  components/
    atoms/
    molecules/
    organisms/
  screens/          ← inchangé
```

---

## Tokens

### colors.ts

```ts
export const colors = {
  // Fonds
  bg:      '#080c12',
  s1:      '#0f1520',
  s2:      '#161e2e',
  s3:      '#1e293b',
  border:  '#1e293b',
  borderL: '#2d3f57',

  // Texte
  t1: '#f1f5f9',
  t2: '#94a3b8',
  t3: '#4b5e78',

  // Accents
  cyan:   '#00e5ff',
  blue:   '#3b82f6',
  green:  '#22c55e',
  orange: '#f59e0b',
  red:    '#ef4444',
  purple: '#a78bfa',
  gold:   '#fbbf24',

  // Surfaces tintées (accent + opacité)
  cyanDim:   'rgba(0,229,255,0.12)',
  blueDim:   'rgba(59,130,246,0.12)',
  greenDim:  'rgba(34,197,94,0.12)',
  orangeDim: 'rgba(245,158,11,0.12)',
  redDim:    'rgba(239,68,68,0.12)',
  purpleDim: 'rgba(167,139,250,0.12)',
} as const;
```

### typography.ts

```ts
// Vérifier l'intégration des polices au démarrage US-021
// Outfit : UI général | DM Mono : scores, chiffres, codes
export const fonts = {
  ui:   'Outfit',
  mono: 'DM Mono',
} as const;

export const typography = {
  h1:      { fontFamily: fonts.ui,   fontSize: 24, fontWeight: '800' },
  h2:      { fontFamily: fonts.ui,   fontSize: 18, fontWeight: '700' },
  h3:      { fontFamily: fonts.ui,   fontSize: 15, fontWeight: '600' },
  body:    { fontFamily: fonts.ui,   fontSize: 14, fontWeight: '400' },
  caption: { fontFamily: fonts.ui,   fontSize: 11, fontWeight: '400' },
  label:   { fontFamily: fonts.ui,   fontSize: 10, fontWeight: '700' },
  mono:    { fontFamily: fonts.mono, fontSize: 13, fontWeight: '800' },
  monoSm:  { fontFamily: fonts.mono, fontSize: 10, fontWeight: '600' },
} as const;
```

### spacing.ts

```ts
export const spacing = {
  xs:  4,
  sm:  8,
  md:  12,
  lg:  16,
  xl:  24,
  xxl: 32,
} as const;

export const radius = {
  sm:  6,
  md:  9,
  lg:  14,
  xl:  20,
  full: 9999,
} as const;
```

---

## Atoms

> Primitifs — aucune composition d'autres composants.

### Button

**Variantes** : `primary` | `secondary` | `danger` | `ghost`  
**Props** : `label`, `onPress`, `variant`, `disabled?`, `loading?`, `icon?`

| Variante | Fond | Texte | Bordure |
|---|---|---|---|
| primary | `cyan` | `bg` | — |
| secondary | transparent | `t1` | `borderL` |
| danger | `redDim` | `red` | red 30% |
| ghost | transparent | `t2` | — (underline) |

---

### Badge

> Unifie `ScoringStatusBadge`, `StatusBadge`, `b-live`, `b-green`… des screens.

**Variantes** : `live` | `finished` | `scheduled` | `sport` | `points` | `break` | `set` | `match` | `custom`  
**Props** : `label`, `variant`, `color?` (pour custom), `dot?` (affiche LiveDot)

---

### Text

> Toutes les variantes typographiques. Remplace les `<Text style={{fontSize:…}}>` inline.

**Props** : `variant` (h1/h2/h3/body/caption/label/mono/monoSm), `color?`, `align?`

---

### Avatar

**Props** : `initials`, `size` (sm=24 | md=32 | lg=46), `gradient?` (cyan-blue par défaut), `imageUrl?`  
**Gradients prédéfinis** : cyan-blue | orange | purple | green | pink

---

### Input

**Variantes** : `text` | `search` | `numeric`  
**Props** : `value`, `onChangeText`, `placeholder`, `variant`, `error?`, `icon?`  
**États** : default | focused (bordure cyan + glow) | error (bordure red)

---

### Icon

> Wrapper mince autour de react-native-vector-icons.

**Props** : `name`, `size?` (défaut 20), `color?` (défaut t2)

---

### LiveDot

> Point rouge animé (pulse) indiquant un état en direct.

**Props** : `size?` (défaut 6), `color?` (défaut red)  
Animation : opacity 1 → 0.4 → 1, période 1.2s

---

### Chevron

> Flèche de navigation droite/gauche/haut/bas.

**Props** : `direction?` (right par défaut), `color?` (t3 par défaut), `size?`

---

### SportIconBadge

> Badge carré avec emoji sport sur fond teinté.

**Props** : `sport` ('football' | 'basketball' | 'tennis' | 'rugby' | …), `size?`  
Mapping sport → emoji : football ⚽, basketball 🏀, tennis 🎾, rugby 🏉

---

### ToggleSwitch

> Interrupteur on/off animé.

**Props** : `value`, `onValueChange`, `disabled?`  
Couleurs : on → fond cyanDim / knob cyan | off → fond s3 / knob t3

---

### ProgressBar

**Props** : `value` (0–1), `color?` (défaut cyan→blue gradient), `height?` (défaut 4)

---

### Divider

> Ligne séparatrice horizontale. Composant existant à déplacer dans atoms/.

**Props** : `color?` (border par défaut), `margin?`

---

### GradientText

> Texte avec dégradé de couleurs. Composant existant à déplacer dans atoms/.

**Props** : `children`, `colors?` (défaut cyan→blue→purple), `style?`

---

### GlowContainer

> Container avec halo lumineux. Composant existant à déplacer dans atoms/.

**Props** : `children`, `color?` (cyan par défaut), `intensity?`

---

## Molecules

> Composition de 2–4 atoms. Pas d'état réseau interne.

### MatchCard

> Card de match avec équipes, score, statut.

**Props** : `homeTeam`, `awayTeam`, `homeScore?`, `awayScore?`, `status`, `period?`, `competition?`, `onPress?`  
**Variantes visuelles** : bordure gauche colorée selon statut (red=LIVE, green=FINISHED, t3=SCHEDULED)

---

### LeagueRow

> Ligne de liste ligue avec avatar, nom, nb membres, bouton rejoindre/voir.

**Props** : `name`, `memberCount`, `adminName`, `onPress?`, `action?` ('join' | 'view')

---

### PredictionCard

> Card pronostic avec info match + prono soumis + badge scoring.

**Props** : `item: PredictionListItem`, `onPress?`  
Extrait de `MyPredictionsScreen` (composant inline existant).

---

### LeaderboardRow

> Ligne classement : rang + avatar + nom + points + delta.

**Props** : `rank`, `name`, `points`, `delta?` (positif=vert, négatif=rouge), `isCurrentUser?`  
Podium (rang 1–3) : fond et couleur spéciaux (gold/silver/bronze).

---

### StatRow

> Comparaison stat home vs away avec label centré.

**Props** : `label`, `homeValue`, `awayValue`, `homeHighlighted?`

---

### ScoreBar

> Barre horizontale bicolore comparant deux valeurs (ex : possession).

**Props** : `homeValue` (0–100), `awayValue` (0–100), `label`, `homeColor?`, `awayColor?`

---

### RuleRow

> Ligne règle de scoring : label + points + état satisfait/non satisfait.

**Props** : `entry: BreakdownEntry`  
Extrait de `ScoringBreakdownScreen` (composant inline existant).

---

### SportChip

> Chip filtre sport cliquable (Tous / Football / Basket / Tennis…).

**Props** : `sport`, `selected`, `onPress`  
Couleur active par sport : football=blue, basketball=orange, tennis=green.

---

### MenuRow

> Ligne de menu navigation (ProfileScreen, settings).

**Props** : `icon`, `label`, `sublabel?`, `value?`, `onPress?`, `rightElement?`  
Extrait de `ProfileScreen` (pattern répété).

---

### NotificationItem

> Item notification : icône + titre + description + timestamp + point non-lu.

**Props** : `icon`, `title`, `description`, `time`, `unread?`, `onPress?`

---

### SectionHeader

> En-tête de section avec bordure gauche accent (journée, date, set).

**Props** : `label`, `sublabel?`, `accentColor?` (cyan par défaut)

---

### PeriodScore

> Affichage score par période (mi-temps, quart, set) en grille 3 colonnes.

**Props** : `periods: Array<{ label: string; homeScore: number; awayScore: number }>`

---

### PlayerRow

> Ligne joueur dans composition : numéro + nom + position.

**Props** : `number?`, `name`, `position?`, `side` ('home' | 'away')

---

### ScoreControl

> Contrôle saisie score avec boutons +/− et affichage central.

**Props** : `value`, `onChange`, `min?` (défaut 0), `max?`, `label?`  
Utilisé dans PredictionForm football/basketball.

---

### TabBar

> Barre d'onglets horizontale réutilisable.

**Props** : `tabs: Array<{ key: string; label: string }>`, `activeTab`, `onTabChange`, `variant?` ('pills' | 'underline')

---

### SelectGroup

> Groupe de pills à sélection exclusive (ex : vainqueur tennis).

**Props** : `options: Array<{ value: string; label: string }>`, `value`, `onChange`

---

### EmptyState

> État vide générique réutilisable (liste vide, données absentes).

**Props** : `icon?`, `title`, `subtitle?`, `action?` (label + onPress)  
Remplace les implémentations inline dans tous les screens.

---

### CompetitionCard

> Card compétition avec logo, nom, pays, sport. Composant existant à déplacer.

**Props** : `name`, `country?`, `logoUrl?`, `sport`, `onPress?`

---

### RecapCard

> Récap pronostic soumis. Composant existant à déplacer depuis `predictions/`.

**Props** : `prediction`, `fixture`, `sport`

---

## Organisms

> Composants complexes, souvent avec props riches ou état local (scroll, tabs, expansion).

### BottomNav

> Barre de navigation principale (5 tabs + bouton LIVE central surélevé).

**Props** : `activeRoute`, `onNavigate`  
Tabs : Home | Ligues | LIVE (bouton central rouge) | Résultats | Profil  
À créer en remplacement de la nav actuelle dans `App.tsx`.

---

### MatchList

> FlatList de matchs avec section headers par journée/date, état vide et loading.

**Props** : `matches`, `loading?`, `emptyLabel?`, `onPressMatch`, `sectionBy?` ('matchday' | 'date')

---

### LeaderboardTable

> Classement complet avec podium top 3 et liste scrollable.

**Props** : `entries`, `currentUserId?`, `loading?`

---

### TimelineTab

> Timeline d'événements football (buts, cartons, remplacements).

**Props** : `events: MatchEvent[]`, `homeName`, `awayName`  
Extrait de `EventDetailScreen` (composant inline existant).

---

### TennisTimelineTab

> Timeline tennis groupée par set avec jeux et breaks.

**Props** : `events: MatchEvent[]`, `homeName`, `awayName`  
Extrait de `EventDetailScreen` (composant inline existant).

---

### ComposTab

> Compositions multi-sport (football terrain, basketball 5 titulaires, tennis coach).

**Props** : `lineups`, `playerStats?`, `sportSlug`, `homeName`, `awayName`  
Extrait de `EventDetailScreen`.

---

### StatsTab

> Statistiques du match avec barres comparatives home/away.

**Props** : `stats: MatchStat[]`, `playerStats?`, `sportSlug`  
Extrait de `EventDetailScreen`.

---

### PredictionFormFactory

> Formulaire de pronostic routé par sport. Composant existant à déplacer depuis `predictions/`.

**Props** : `sport`, `fixture`, `onSubmit`, `existingPrediction?`  
Contient : `FootballPredictionForm`, `BasketballPredictionForm`, `TennisPredictionForm`

---

### NotificationCenter

> Liste de notifications groupées par date avec indicateur non-lu global.

**Props** : `notifications`, `loading?`, `onMarkRead`, `onPressItem`

---

### QuickPredictBottomSheet

> Bottom sheet de prono rapide (inline ou overlay).

**Props** : `fixture`, `sport`, `onSubmit`, `onDismiss`, `existingPrediction?`  
Utilisé par US-045 (Prédiction Rapide).

---

### ScreenShell

> Layout de base partagé par ~15 screens : SafeAreaView + header optionnel + ScrollView ou FlatList + gestion keyboard.  
> Remplace la couche "templates" — évite la duplication de layout entre screens sans ajouter un niveau architectural.

**Props** :
```ts
interface ScreenShellProps {
  children: React.ReactNode;
  title?: string;               // header centré
  onBack?: () => void;          // affiche chevron gauche si fourni
  rightAction?: React.ReactNode; // élément header droite (icône, bouton)
  scrollable?: boolean;         // défaut true — false pour FlatList custom
  noPadding?: boolean;          // désactive le padding horizontal standard
  loading?: boolean;            // affiche un spinner centré
}
```

**Variantes de layout couvertes** :

| Variante | Screens concernés |
|---|---|
| Header + scroll | ProfileScreen, LeagueDetailScreen, ScoringBreakdownScreen, AdminRuleDetailScreen… |
| Header + FlatList (noPadding) | LiveScreen, ResultsScreen, SportEventsScreen, MyPredictionsScreen… |
| Sans header (plein écran) | OnboardingScreen, SplashScreen, AuthChoiceScreen |
| Header + back | EventDetailScreen, AdminUserDetailScreen, LeagueRulesScreen… |

**Comportement** :
- `SafeAreaView` avec `edges={['top', 'bottom']}` par défaut
- `KeyboardAvoidingView` activé si `scrollable=true`
- Header utilise les atoms `Text` (h2) + `Chevron` + `Icon`
- Loading state : `ActivityIndicator` centré avec fond `bg`

---

## Inventaire complet

| Niveau | Composant | Action |
|---|---|---|
| **Atom** | Button | Créer |
| **Atom** | Badge | Créer |
| **Atom** | Text | Créer |
| **Atom** | Avatar | Créer |
| **Atom** | Input | Créer |
| **Atom** | Icon | Créer |
| **Atom** | LiveDot | Créer |
| **Atom** | Chevron | Créer |
| **Atom** | SportIconBadge | Créer |
| **Atom** | ToggleSwitch | Créer |
| **Atom** | ProgressBar | Créer |
| **Atom** | Divider | Déplacer |
| **Atom** | GradientText | Déplacer |
| **Atom** | GlowContainer | Déplacer |
| **Molecule** | MatchCard | Créer |
| **Molecule** | LeagueRow | Créer |
| **Molecule** | PredictionCard | Extraire |
| **Molecule** | LeaderboardRow | Créer |
| **Molecule** | StatRow | Créer |
| **Molecule** | ScoreBar | Créer |
| **Molecule** | RuleRow | Extraire |
| **Molecule** | SportChip | Créer |
| **Molecule** | MenuRow | Extraire |
| **Molecule** | NotificationItem | Créer |
| **Molecule** | SectionHeader | Créer |
| **Molecule** | PeriodScore | Créer |
| **Molecule** | PlayerRow | Créer |
| **Molecule** | ScoreControl | Créer |
| **Molecule** | TabBar | Créer |
| **Molecule** | SelectGroup | Créer |
| **Molecule** | EmptyState | Créer |
| **Molecule** | CompetitionCard | Déplacer |
| **Molecule** | RecapCard | Déplacer |
| **Organism** | BottomNav | Créer |
| **Organism** | MatchList | Créer |
| **Organism** | LeaderboardTable | Créer |
| **Organism** | TimelineTab | Extraire |
| **Organism** | TennisTimelineTab | Extraire |
| **Organism** | ComposTab | Extraire |
| **Organism** | StatsTab | Extraire |
| **Organism** | PredictionFormFactory | Déplacer |
| **Organism** | NotificationCenter | Créer |
| **Organism** | QuickPredictBottomSheet | Créer |
| **Organism** | ScreenShell | Créer |

**Total : 14 atoms · 19 molecules · 11 organisms = 44 composants**  
**Actions : 30 à créer · 8 à extraire des screens · 5 à déplacer (+ 1 ScreenShell remplace les templates)**

---

## Couverture écrans

| Écran | Atoms | Molecules | Organisms |
|---|---|---|---|
| Onboarding | Button, Text, GradientText | — | ScreenShell (sans header) |
| AuthChoice | Button, Text, Icon | — | ScreenShell (sans header) |
| Login | Button, Text, Input | — | ScreenShell (sans header) |
| Dashboard | Text, Badge, Avatar | MatchCard, LeagueRow, SectionHeader | ScreenShell, MatchList, BottomNav |
| LiveScreen | Text, Badge, LiveDot | MatchCard, SportChip, SectionHeader | ScreenShell, MatchList, BottomNav |
| ResultsScreen | Text, Badge | MatchCard, SportChip, SectionHeader, PeriodScore | ScreenShell, MatchList, BottomNav |
| LeaderboardScreen | Text, Avatar | LeaderboardRow | ScreenShell, LeaderboardTable, BottomNav |
| ProfileScreen | Text, Avatar, Badge, ProgressBar | MenuRow, StatRow | ScreenShell, BottomNav |
| MyLeaguesScreen | Text | LeagueRow, EmptyState | ScreenShell, BottomNav |
| LeagueDetailScreen | Text, Badge | LeagueRow, LeaderboardRow, MatchCard, TabBar | ScreenShell, LeaderboardTable |
| LeagueMatchdayScreen | Text, Badge | MatchCard, PredictionCard | ScreenShell, MatchList |
| SportEventsScreen | Text, Badge, SportIconBadge | MatchCard, SportChip, SectionHeader | ScreenShell, MatchList |
| EventDetailScreen | Text, Badge, LiveDot | TabBar, StatRow, ScoreBar, PeriodScore, PlayerRow | ScreenShell, TimelineTab, TennisTimelineTab, ComposTab, StatsTab |
| PredictionFormScreen | Text, Input, Button | ScoreControl, SelectGroup, RecapCard, TabBar | PredictionFormFactory |
| MyPredictionsScreen | Text, Badge, SportIconBadge | PredictionCard, SportChip, EmptyState | BottomNav |
| ScoringBreakdownScreen | Text, Badge | RuleRow, StatRow, EmptyState | — |
| CreateLeagueScreen | Text, Input, Button, ToggleSwitch | SelectGroup, MenuRow | — |
| JoinLeagueScreen | Text, Input, Button | LeagueRow, EmptyState | — |
| PredictionFormScreen | Text, Input, Button | ScoreControl, SelectGroup, RecapCard, TabBar | ScreenShell, PredictionFormFactory |
| MyPredictionsScreen | Text, Badge, SportIconBadge | PredictionCard, SportChip, EmptyState | ScreenShell, BottomNav |
| ScoringBreakdownScreen | Text, Badge | RuleRow, StatRow, EmptyState | ScreenShell |
| CreateLeagueScreen | Text, Input, Button, ToggleSwitch | SelectGroup, MenuRow | ScreenShell |
| JoinLeagueScreen | Text, Input, Button | LeagueRow, EmptyState | ScreenShell |
| AdminDashboardScreen | Text, Badge | StatRow, MenuRow | ScreenShell |
| AdminScoringScreen | Text, Badge | TabBar, RuleRow, EmptyState | ScreenShell |
| AdminGlobalParamsScreen | Text, Input, ToggleSwitch | MenuRow | ScreenShell |
| AdminRuleDetailScreen | Text, Input, Button | SelectGroup | ScreenShell |
| AdminUsersScreen | Text, Badge, Avatar | MenuRow, EmptyState | ScreenShell |
| AdminCompetitionsScreen | Text, Badge, SportIconBadge | CompetitionCard, SportChip, TabBar | ScreenShell |
| LeagueRulesScreen | Text, Badge | RuleRow, TabBar | ScreenShell |

> Écrans futurs (US-022, 013, 018, 019, 020) couverts par : ScreenShell + NotificationCenter, QuickPredictBottomSheet, NotificationItem, EmptyState.
