# /sport-data-allsports-archive — Archive AllSports API (RÉFÉRENCE HISTORIQUE)

> 🔒 **ARCHIVE — NE PAS INVOQUER EN MODE `/implement`.**
>
> Ce fichier est conservé pour :
> - Comprendre les `external_id` AllSports encore stockés en base (`DsFixture.external_id`, `DsCompetition.external_id`).
> - Documenter l'historique du projet (provider initial avant la migration du 2026-06-23).
> - Servir de référence si AllSports est réintégré un jour pour un sport en pause.
>
> **Provider football actuel** : football-data.org v4 — voir `/football-expert`.
> **Provider basket / tennis actuels** : aucun (sports en pause V1) — voir `/sport-expert`.
>
> Pour toute implémentation sport, passer par `/sport-expert` qui route vers le bon expert provider.

---

# Référence AllSports API (historique)

Référence exhaustive basée sur des appels API réels. Conservée pour comprendre les `external_id` AllSports encore en base et l'historique des sports.

**Fournisseur : AllSports API v2** *(historique — non utilisé en production depuis 2026-06-23)*
Base URL : `https://apiv2.allsportsapi.com`
Auth : paramètre query `APIkey`
Vérification : appels réels effectués le 2026-05-21 et 2026-05-22

**Clés (dans `.env`)** :
- `ALLSPORTS_API_KEY` — basketball + tennis
- `ALLSPORTS_FOOTBALL_KEY` — football (abonnement séparé)

---

## Endpoints disponibles par sport

| Sport | Path | `met` disponibles |
|---|---|---|
| Football | `/football/` | `Leagues`, `Fixtures`, `Livescore`, `Standings`, `Topscorers`, `Teams`, `Players`, `H2H`, `Odds`, `FullOdds`, `Probabilities`, `Comments`, `Videos`, `Countries` |
| Basketball | `/basketball/` | `Leagues`, `Fixtures`, `Livescore`, `Standings`, `Teams`, `Players`, `H2H` |
| Tennis | `/tennis/` | `Leagues`, `Fixtures`, `Livescore`, `Standings`, `Players`, `H2H`, `Countries` |

---

## Paramètres communs

| Paramètre | Type | Sports | Description |
|---|---|---|---|
| `leagueId` | int | Tous | Filtre sur une compétition |
| `matchId` | int | Tous | Un seul match — ne pas combiner avec `from`/`to` |
| `from` / `to` | YYYY-MM-DD | Tous | Plage de dates (requis si `met=Fixtures` sans `matchId`) |
| `timezone` | string | Tous | Ex: `"Europe/Paris"` — ajuste `event_time` |
| `withPlayerStats` | `1` | Football, Basketball | Stats joueur incluses dans chaque fixture |
| `teamId` | int | Football, Basketball | Filtre sur une équipe |
| `firstTeamId` / `secondTeamId` | int | Football, Basketball | Pour `met=H2H` |
| `firstPlayerId` / `secondPlayerId` | int | Tennis | Pour `met=H2H` tennis |
| `league` | string | Tennis | `"ATP"` ou `"WTP"` — pour `met=Standings` tennis uniquement |

**`matchId` — usage recommandé pour MatchDetail :**
Un seul appel retourne le match complet avec goalscorers, cards, substitutes, statistics, lineups. Beaucoup plus efficace que `from`/`to` quand l'`event_key` est connu.

⚠️ **`withPlayerStats=1` en football** ajoute un champ `player_stats` (pas `player_statistics`) structuré différemment des lineups. Voir section dédiée.

---

## Structure commune à tous les sports

Ces champs sont présents dans les fixtures des 3 sports :

| Champ | Type | Notes |
|---|---|---|
| `event_key` | int | ID unique du match (scope par sport — pas global) |
| `event_date` | string | `"YYYY-MM-DD"` |
| `event_time` | string | `"HH:MM"` — heure locale du serveur (approximation UTC) |
| `event_final_result` | string | `"X - Y"` (espace autour du tiret) — football : `""` si à venir ; basketball/tennis : `"-"` si à venir |
| `event_status` | string | Voir tables par sport ci-dessous |
| `event_live` | **string** `"0"` / `"1"` | ⚠️ String, pas booléen ni int |
| `league_name` | string | Nom de la compétition |
| `league_key` | int | ID de la compétition |
| `league_round` | string | Ex: `"Round 37"`, `"Quarter-finals"`, `null` |
| `league_season` | string | Format différent par sport — voir section Saisons |
| `country_name` | string | Pays (football/basket) — ⚠️ circuit en tennis (`"Atp Singles"`) |

---

## FOOTBALL

### met=Fixtures / met=Livescore — Champs complets

| Champ | Type | Description |
|---|---|---|
| `event_home_team` | string | Nom équipe domicile |
| `home_team_key` | int | ⚠️ `home_team_key` — PAS `event_home_team_key` |
| `event_away_team` | string | Nom équipe visiteur |
| `away_team_key` | int | ⚠️ `away_team_key` — PAS `event_away_team_key` |
| `event_halftime_result` | string | Score à la mi-temps `"X - Y"`, `""` si non disponible |
| `event_ft_result` | string | Score à 90' (sans AET ni tirs au but), `""` si à venir |
| `event_penalty_result` | string | Score des tirs au but `"X - Y"`, `""` si aucun |
| `event_stadium` | string | Stade, `""` si inconnu |
| `event_referee` | string | Arbitre, `""` si inconnu |
| `home_team_logo` | string | URL logo — ⚠️ `home_team_logo` PAS `event_home_team_logo` |
| `away_team_logo` | string | URL logo — même convention |
| `event_country_key` | int | ID du pays |
| `league_logo` | string | URL logo de la compétition |
| `country_logo` | string | URL logo du pays |
| `event_home_formation` | string | `"4-3-3"`, `""` si inconnue |
| `event_away_formation` | string | idem |
| `fk_stage_key` | int | ID de la phase |
| `stage_name` | string | `"Current"`, `"Group Stage"`, `"Quarter-finals"`… |
| `league_group` | string / null | Groupe (ex: `"A"`) — `null` si phase sans groupes |
| `goalscorers` | array | Voir sous-structure |
| `substitutes` | array | Voir sous-structure |
| `cards` | array | Voir sous-structure |
| `vars` | object | `{home_team: [], away_team: []}` — souvent vide |
| `lineups` | object | Voir sous-structure |
| `statistics` | array | Voir sous-structure |

**Différences Livescore vs Fixtures :**
- `event_live: "1"` pour tous
- `event_ft_result: ""` (match non terminé)
- `goalscorers`, `cards`, `substitutes` peuvent être `[]`

### Valeurs de `event_status` — Football

| Valeur | Signification |
|---|---|
| `""` / `"NS"` / `"Not Started"` | Programmé |
| `"1"` … `"90"` | Minute en cours (string numérique) |
| `"45+2"`, `"90+3"` | Temps additionnel |
| `"HT"` | Mi-temps |
| `"ET"` | Prolongations |
| `"Break"` | Pause entre mi-temps / prolongations |
| `"Pen."` | Tirs au but |
| `"Finished"` | Terminé (temps réglementaire) |
| `"After ET"` / `"Finished AET"` / `"After Over Time"` | Terminé après prolongations |
| `"After Penalties"` | Terminé aux tirs au but |
| `"Cancelled"` / `"Abandoned"` | Annulé / Abandonné |
| `"Postponed"` | Reporté |
| `"Suspended"` / `"Interrupted"` | Suspendu / Interrompu |
| `"Awarded"` | Résultat sur tapis vert |

### Lire le score football selon le contexte

| Champ | Contenu | Quand l'utiliser |
|---|---|---|
| `event_halftime_result` | Score à la mi-temps | Pronostic mi-temps |
| `event_ft_result` | Score à 90' (jamais AET ni pen.) | Pronostic score exact championnat |
| `event_final_result` | Score définitif après AET/pen. si applicable | Pronostic vainqueur, coupe |
| `event_penalty_result` | Score des tirs au but | Détecter/scorer un match aux pen. |

```typescript
// Détecter le type de fin
const isAET = ['After ET', 'Finished AET', 'After Over Time'].includes(event_status);
const isPen = event_penalty_result !== '';
```

### Sous-structure : `goalscorers`

Chaque objet = un but. Un seul côté (home ou away) est rempli à la fois.

| Champ | Type | Description |
|---|---|---|
| `time` | string | `"14"`, `"90+6"` — minute |
| `home_scorer` | string | Nom buteur domicile, `""` si but visiteur |
| `home_scorer_id` | string | ID numérique en string, `""` si absent |
| `home_assist` | string | Nom assisteur, `""` si absent |
| `home_assist_id` | string | ID assisteur, `""` si absent |
| `away_scorer` | string | Nom buteur visiteur, `""` si but domicile |
| `away_scorer_id` | string | `""` si absent |
| `away_assist` | string | `""` si absent |
| `away_assist_id` | string | `""` si absent |
| `score` | string | Score au moment du but ex: `"1 - 0"` |
| `info` | string | `""` normal, `"penalty"`, `"own goal"` |
| `info_time` | string | `"1st Half"` ou `"2nd Half"` |

**But contre son camp :** `home_scorer = ""`, `away_scorer = ""`, `info = "home"` (ou `"away"`) — les deux scorers sont vides.

### Sous-structure : `substitutes`

⚠️ **Piège majeur** : `home_scorer` et `away_scorer` changent de **type** selon le côté.

| Champ | Type | Description |
|---|---|---|
| `time` | string | Minute de la substitution |
| `score` | string | `"substitution"` — valeur fixe |
| `home_scorer` | object `{in, out, in_id, out_id}` OU array `[]` | Objet si substitution côté domicile, `[]` sinon |
| `home_scorer.in` | string | Joueur entrant |
| `home_scorer.out` | string | Joueur sortant |
| `home_scorer.in_id` | int | ID joueur entrant |
| `home_scorer.out_id` | int | ID joueur sortant |
| `away_scorer` | object `{in, out, in_id, out_id}` OU array `[]` | Objet si substitution côté visiteur, `[]` sinon |
| `home_assist` | null | Toujours `null` |
| `away_assist` | null | Toujours `null` |
| `info` | null | Toujours `null` |
| `info_time` | string | `"1st Half"` ou `"2nd Half"` |

```typescript
// Pattern de lecture obligatoire
const sub = substitutes[i];
if (sub.score !== 'substitution') return;
if (Array.isArray(sub.home_scorer) === false && sub.home_scorer) {
  // substitution domicile : sub.home_scorer.in, sub.home_scorer.out
}
if (Array.isArray(sub.away_scorer) === false && sub.away_scorer) {
  // substitution visiteur
}
```

### Sous-structure : `cards`

| Champ | Type | Description |
|---|---|---|
| `time` | string | Minute |
| `home_fault` | string | Joueur domicile sanctionné, `""` si côté visiteur |
| `home_player_id` | string | ID en string, `""` si absent |
| `away_fault` | string | Joueur visiteur sanctionné, `""` si côté domicile |
| `away_player_id` | string | ID en string, `""` si absent |
| `card` | string | `"yellow card"` ou `"red card"` |
| `info` | string | `""` — informations supplémentaires |
| `info_time` | string | `"1st Half"` ou `"2nd Half"` |

### Sous-structure : `lineups`

Deux clés `home_team` et `away_team`, chacune contenant :

| Champ | Type | Description |
|---|---|---|
| `starting_lineups` | array | 11 joueurs titulaires |
| `starting_lineups[].player` | string | Nom complet |
| `starting_lineups[].player_number` | int | Numéro de maillot |
| `starting_lineups[].player_position` | int | `1`=GK, `2–5`=DEF, `6–8`=MID, `9–11`=ATT |
| `starting_lineups[].player_country` | null | Toujours `null` |
| `starting_lineups[].player_key` | int | ID du joueur |
| `starting_lineups[].info_time` | string | `""` — toujours vide |
| `substitutes` | array | Remplaçants disponibles |
| `substitutes[].player_position` | int | Toujours `0` pour les remplaçants |
| `coaches` | array | `[{"coache": "Nom", "coache_country": null}]` |
| `missing_players` | array | Joueurs absents (blessés/suspendus), souvent `[]` |

⚠️ **Typo API** : le champ s'appelle `"coache"` (pas `"coach"`).

### Sous-structure : `statistics` (football)

| Champ | Type | Description |
|---|---|---|
| `type` | string | Nom de la statistique |
| `home` | string | Valeur domicile (string numérique ou `"58%"`) |
| `away` | string | Valeur visiteur |

Types observés : `"Ball Possession"`, `"Shots Total"`, `"Shots On Goal"`, `"Shots Off Goal"`, `"Shots Blocked"`, `"Shots Inside Box"`, `"Shots Outside Box"`, `"On Target"`, `"Off Target"`, `"Corners"`, `"Offsides"`, `"Fouls"`, `"Yellow Cards"`, `"Red Cards"`, `"Saves"`, `"Attacks"`, `"Dangerous Attacks"`, `"Passes Total"`, `"Passes Accurate"`, `"Free Kick"`, `"Throw In"`, `"Goal Kick"`, `"Substitution"`

---

## met=Probabilities — Football uniquement

**Structure :** `result` est un array (un objet par match).

Contient tous les champs d'un fixture + les champs de probabilité :

| Champ | Type | Description |
|---|---|---|
| `event_HW` | string | `"45.00"` — % victoire domicile |
| `event_D` | string | `"26.00"` — % nul |
| `event_AW` | string | `"29.00"` — % victoire visiteur |
| `event_HW_D` | string | % double chance 1X |
| `event_AW_D` | string | % double chance X2 |
| `event_HW_AW` | string | % double chance 12 |
| `event_O` | string | % Over 2.5 |
| `event_U` | string | % Under 2.5 |
| `event_O_1` | string | % Over 1.5 |
| `event_U_1` | string | % Under 1.5 |
| `event_O_3` | string | % Over 3.5 |
| `event_U_3` | string | % Under 3.5 |
| `event_bts` | string | % Both Teams Score |
| `event_ots` | string | % One Team Scores |
| `event_ah_h_45` … `event_ah_h_-45` | string | % Asian Handicap home (par palier de 0.5) |
| `event_ah_a_45` … `event_ah_a_-45` | string | % Asian Handicap away |

⚠️ Toutes les valeurs sont des **strings** avec 2 décimales (ex: `"45.00"`). `HW + D + AW = 100`.

---

## met=Odds — Football uniquement

⚠️ **Structure différente des autres endpoints** : `result` est un **objet keyed par `matchId`** (string), contenant un array de bookmakers — PAS un array direct.

```json
{"success": 1, "result": {"1409711": [{...bookmaker...}, ...]}}
```

| Champ | Type | Description |
|---|---|---|
| `match_id` | int | ID du match |
| `odd_bookmakers` | string | Nom du bookmaker |
| `odd_1` / `odd_x` / `odd_2` | float ou null | Cotes 1X2 |
| `odd_1x` / `odd_12` / `odd_x2` | float ou null | Double chances — `null` si non proposé |
| `ah-4.5_1` … `ah+4.5_1` | float ou null | Asian Handicap domicile (paliers 0.5) |
| `ah-4.5_2` … `ah+4.5_2` | float ou null | Asian Handicap visiteur |
| `o+0.5` … `o+5.5` | float ou null | Over par palier |
| `u+0.5` … `u+5.5` | float ou null | Under par palier |
| `bts_yes` / `bts_no` | float ou null | Both Teams Score |

Bookmakers observés : bwin, bet365, WilliamHill, Unibet, Betfair, 1xBet, Betano, Superbet, Betway, Tipico, 888Sport, Dafabet et d'autres. La plupart ont des `null` sur les marchés AH et O/U.

---

## met=Fixtures avec withPlayerStats=1 — Football

⚠️ **Champ différent de basketball** : `player_stats` (pas `player_statistics`), structuré `{home: [], away: []}` (pas `home_team`/`away_team`).

Le champ `player_stats` est absent si les stats ne sont pas disponibles pour ce match (retourne `{}` ou `{home:[], away:[]}`). Toujours vérifier avant d'accéder.

| Champ | Type | Description |
|---|---|---|
| `player_name` | string | Nom complet du joueur |
| `player_key` | int | ID du joueur |
| `player_number` | int | Numéro de maillot |
| `player_position` | string | `"Goalkeepers"`, `"Defenders"`, `"Midfielders"`, `"Forwards"` ⚠️ string (vs int dans `lineups`) |
| `player_isCaptain` | string | `""` ou `"true"` — ⚠️ string, pas booléen |
| `player_isSubst` | string | `"True"` / `"False"` — ⚠️ string, pas booléen |
| `player_minutes_played` | int | Minutes jouées |
| `player_rating` | float | Note du joueur ex: `7.3` — seul champ float de la structure |
| `player_goals` | int | Buts marqués |
| `player_goals_conceded` | int | Buts encaissés (gardiens) |
| `players_minus_goals` | int | ⚠️ Typo dans l'API (`players_` au lieu de `player_`) — buts encaissés gardien |
| `player_assists` | int | Passes décisives |
| `player_total_shots` | int | Tirs totaux |
| `player_shots_on_goal` | int | Tirs cadrés |
| `player_passes` | int | Passes totales |
| `player_passes_acc` | int | Passes réussies |
| `player_key_passes` | int | Passes clés |
| `player_tackles` | int | Tacles |
| `player_blocks` | int | Contres |
| `player_interceptions` | int | Interceptions |
| `player_clearances` | int | Dégagements |
| `player_duels_total` | int | Duels totaux |
| `player_duels_won` | int | Duels gagnés |
| `player_aerials_won` | int | Duels aériens gagnés |
| `player_dribble_attempts` | int | Tentatives de dribble |
| `player_dribble_succ` | int | Dribbles réussis |
| `player_dribbled_past` | int | Fois dribblé |
| `player_total_crosses` | int | Centres totaux |
| `player_acc_crosses` | int | Centres réussis |
| `player_offsides` | int | Hors-jeux |
| `player_fouls_drawn` | int / **null** | Fautes subies — ⚠️ peut être `null` (pas 0) |
| `player_fouls_commited` | int | Fautes commises |
| `player_yellow_cards` | int | Cartons jaunes |
| `player_red_cards` | int | Cartons rouges |
| `player_saves` | int | Arrêts (gardiens) |
| `player_punches` | int | Dégagements au poing (gardiens) |
| `player_saves_inside_box` | int | Arrêts dans la surface (gardiens) |
| `player_pen_score` | int | Penalties marqués |
| `player_pen_miss` | int | Penalties ratés |
| `player_pen_save` | int | Penalties arrêtés (gardiens) |
| `player_pen_committed` | int | Penalties provoqués |
| `player_pen_won` | int | Penalties obtenus |
| `player_hit_woodwork` | int | Frappes sur le poteau/barre |
| `player_dispossesed` | int | ⚠️ Typo dans l'API (`dispossesed` avec un seul `s`) — fois dépossédé |

**Pièges critiques `withPlayerStats=1` :**
- `player_position` est une string catégorie (`"Goalkeepers"`) — **différent** de `lineups` où c'est un int (`1`)
- `player_fouls_drawn` peut être `null` (pas `0`) — tester `!= null` avant d'utiliser
- Deux typos dans l'API : `players_minus_goals` et `player_dispossesed`
- `player_isCaptain` et `player_isSubst` sont des strings (`"true"`, `"False"`) — ne pas comparer à des booléens

---

## met=H2H — Confrontations directes

### Football

```
GET /football/?met=H2H&firstTeamId=80&secondTeamId=50&APIkey=...
```

**Structure** : `result` est un **objet** avec 3 clés (pas un array) :

| Clé | Contenu |
|---|---|
| `H2H` | Array des confrontations directes entre les deux équipes |
| `firstTeamResults` | Array des 10 derniers résultats de la première équipe |
| `secondTeamResults` | Array des 10 derniers résultats de la seconde équipe |

Les matchs dans chaque array sont des **fixtures allégées** — sous-ensemble de champs, sans goalscorers/cards/substitutes/lineups/statistics :
`event_key`, `event_date`, `event_time`, `event_home_team`, `home_team_key`, `event_away_team`, `away_team_key`, `home_team_logo`, `away_team_logo`, `event_halftime_result`, `event_final_result`, `event_status`, `country_name`, `league_name`, `league_key`, `league_round`, `league_season`, `event_live`, `event_country_key`

⚠️ `H2H` peut être vide (`[]`) si les deux équipes ne se sont jamais affrontées dans la base AllSports.

### Tennis

```
GET /tennis/?met=H2H&firstPlayerId=2072&secondPlayerId=396&APIkey=...
```

Même structure `{H2H: [], firstTeamResults: [], secondTeamResults: []}`. Les fixtures tennis H2H sont allégées également :
`event_key`, `event_date`, `event_time`, `event_first_player`, `first_player_key`, `event_second_player`, `second_player_key`, `event_final_result`, `event_game_result`, `event_serve`, `event_winner`, `event_status`, `country_name`, `league_name`, `league_key`, `league_round`, `league_season`, `event_live`, `event_first_player_logo`, `event_second_player_logo`

⚠️ Pas de `scores`, `pointbypoint`, ni `statistics` dans les H2H.

---

## met=Standings — Classements

### Football

```
GET /football/?met=Standings&leagueId=152&APIkey=...
```

**Structure** : `result` est un objet `{total: [], home: [], away: []}` — le classement général + classements domicile/extérieur séparés.

| Champ | Type | Description |
|---|---|---|
| `standing_place` | int | Rang dans le classement |
| `standing_place_type` | string | Qualification/relégation ex: `"Promotion - Champions League (League phase)"`, `""` si neutre |
| `standing_team` | string | Nom de l'équipe |
| `team_key` | int | ID de l'équipe |
| `team_logo` | string | URL logo de l'équipe |
| `standing_P` | int | Matchs joués |
| `standing_W` | int | Victoires |
| `standing_D` | int | Nuls |
| `standing_L` | int | Défaites |
| `standing_F` | int | Buts marqués |
| `standing_A` | int | Buts encaissés |
| `standing_GD` | int | Différence de buts |
| `standing_PTS` | int | Points |
| `standing_LP` | int | Défaites à domicile (usage unclear) |
| `standing_WP` | int | Victoires à domicile (usage unclear) |
| `standing_updated` | string | `"YYYY-MM-DD HH:MM:SS"` — dernière mise à jour |
| `league_key` | int | ID de la compétition |
| `league_season` | string | Ex: `"2025/2026"` |
| `league_round` | string | `""` pour les ligues, non vide pour les tournois |
| `fk_stage_key` | int | ID de la phase |
| `stage_name` | string | `"Current"`, `"Group Stage"`… |

### Basketball

```
GET /basketball/?met=Standings&leagueId=766&APIkey=...
```

Même structure `{total, home, away}`. Champs différents du football :

| Champ | Type | Description |
|---|---|---|
| `standing_place` | int | Rang |
| `standing_place_type` | string | Ex: `"Promotion - NBA (Play Offs: 1/8-finals)"` |
| `standing_team` | string | Nom équipe |
| `team_key` | int | ID équipe |
| `standing_P` | int | Matchs joués |
| `standing_W` | int | Victoires |
| `standing_WO` | int | ⚠️ Victoires en overtime — `-1` si non applicable |
| `standing_L` | int | Défaites |
| `standing_LO` | int | ⚠️ Défaites en overtime — `-1` si non applicable |
| `standing_F` | int | Points marqués (total saison) |
| `standing_A` | int | Points encaissés (total saison) |
| `standing_PCT` | string | `""` — non utilisé |
| `league_round` | string | Conférence : `"Western Conference"`, `"Eastern Conference"` |
| `standing_updated` | string | `"YYYY-MM-DD HH:MM:SS"` |

⚠️ **Pas de** `standing_D`, `standing_GD`, `standing_PTS`, `team_logo` en basketball.
⚠️ `standing_WO` et `standing_LO` valent `-1` quand la donnée n'est pas disponible (pas `0`).

### Tennis

```
GET /tennis/?met=Standings&league=ATP&APIkey=...    ← Classement ATP
GET /tennis/?met=Standings&league=WTP&APIkey=...    ← Classement WTA
```

**Structure complètement différente** : `result` est un **array** (pas un objet).

| Champ | Type | Description |
|---|---|---|
| `place` | string | Rang (string, pas int) |
| `player` | string | Nom du joueur |
| `player_key` | int | ID du joueur |
| `league` | string | `"ATP"` ou `"WTA"` |
| `movement` | string | `"same"`, `"up"`, `"down"` — évolution de rang |
| `country` | string | Pays du joueur ex: `"Italy"` |
| `points` | string | Points ATP/WTA (string, pas int) |

⚠️ `place` et `points` sont des **strings** (pas des ints).
⚠️ Retourne 2 000+ joueurs sans pagination — ne pas appeler fréquemment.
⚠️ `league=WTP` (pas `WTA`) — c'est la valeur attendue par l'API.

---

## BASKETBALL

### met=Fixtures / met=Livescore — Champs complets

Champs **communs avec le football** (même nom, même type) :
`event_key`, `event_date`, `event_time`, `event_home_team`, `home_team_key`, `event_away_team`, `away_team_key`, `event_final_result`, `event_status`, `event_live`, `country_name`, `league_name`, `league_key`, `league_round`, `league_season`

Champs **spécifiques au basketball** :

| Champ | Type | Description |
|---|---|---|
| `event_quarter` | string | Quart en cours ex: `"3rd Quarter"`, `""` si terminé |
| `event_home_team_logo` | string | ⚠️ URL base `/logo-basketball/` (vs `/logo/` en foot) |
| `event_away_team_logo` | string | Même convention |
| `scores` | object | Voir sous-structure |
| `statistics` | array | 4 stats seulement (voir ci-dessous) |
| `lineups` | object | Structure allégée (voir ci-dessous) |
| `player_statistics` | object | Stats individuelles (absent en foot/tennis) |

Champs **absents en basketball** (présents en football) :
`event_halftime_result`, `event_ft_result`, `event_penalty_result`, `event_stadium`, `event_referee`, `event_home/away_formation`, `league_logo`, `country_logo`, `event_country_key`, `fk_stage_key`, `stage_name`, `league_group`, `goalscorers`, `substitutes`, `cards`, `vars`

### Valeurs de `event_status` — Basketball

| Valeur | `event_quarter` | Signification |
|---|---|---|
| `""` / `"NS"` | `""` | Programmé |
| string numérique ex: `"3"` | `"3rd Quarter"` | ⚠️ Minute dans le quart courant (pas le numéro de quart) |
| `"HT"` | `"Half Time"` | Mi-temps |
| `"OT"` | `"Over Time"` | Prolongation |
| `"Finished"` | `""` | Terminé |
| `"After Over Time"` | `""` | Terminé après prolongation |
| `"Postponed"` | — | Reporté |
| `"Cancelled"` | — | Annulé |

⚠️ **Piège critique** : pendant un match live, `event_status` contient la **minute dans le quart** (ex: `"3"` = 3e minute du quart). Le **quart courant** est dans `event_quarter` (ex: `"3rd Quarter"`). Ne jamais interpréter `event_status` comme un numéro de quart.

### Sous-structure basketball : `scores`

Objet fixe avec exactement 4 clés, plus `"OverTime"` si prolongation :

| Champ | Type | Description |
|---|---|---|
| `1stQuarter` | array | `[{score_home: "X", score_away: "Y"}]` ou `[]` si pas encore joué |
| `2ndQuarter` | array | idem |
| `3rdQuarter` | array | idem |
| `4thQuarter` | array | idem |
| `OverTime` | array | Présent uniquement si prolongation |

Chaque élément : `score_home` et `score_away` sont des **strings** (pas des ints).
Quart non joué = tableau vide `[]`.
Le score de l'overtime n'a **pas** de `"5thQuarter"` — il n'est accessible que via `event_final_result`.

```typescript
const q1 = scores['1stQuarter']?.[0]; // {score_home: "28", score_away: "24"} ou undefined
const inOT = 'OverTime' in scores && scores['OverTime'].length > 0;
```

### Sous-structure basketball : `statistics`

Même forme `{type, home, away}`. **17 types observés** (NBA playoffs, mai 2025) :
`"Total Assists"`, `"Total Blocks"`, `"Total Field Goals"`, `"Attempts Field Goals"`, `"Pct Field Goals"`, `"Total FreeThrows"`, `"Pct FreeThrows"`, `"Attempts FreeThrows"`, `"Total Personal Fouls"`, `"Total Rebounds"`, `"Defense Rebounds"`, `"Offence Rebounds"`, `"Total Steals"`, `"Total Threepoint Goals"`, `"Pct Threepoint Goals"`, `"Attempts Threepoint Goals"`, `"Total Turnovers"`

⚠️ Le nombre de types varie selon la compétition — toujours itérer sur le tableau, ne jamais hardcoder les clés.

### Sous-structure basketball : `lineups`

Contient `home_team` et `away_team` avec `starting_lineups` et `substitutes`.

| Champ | Type | Différence vs football |
|---|---|---|
| `player` | string | Nom abrégé ex: `"M. Bridges"` (vs nom complet en foot) |
| `player_id` | int | ⚠️ `player_id` — PAS `player_key` comme en football |

Champs **absents** vs football : `player_number`, `player_position`, `player_country`, `info_time`, `coaches`, `missing_players`

⚠️ **Doublons** : les lineups basketball peuvent contenir le même joueur plusieurs fois avec des `player_id` différents (problème de données amont AllSports).

### Sous-structure basketball : `player_statistics`

Objet avec `home_team` et `away_team`, chacun tableau de joueurs.

| Champ | Type | Description |
|---|---|---|
| `player` | string | Nom abrégé |
| `player_id` | int | ID du joueur |
| `player_points` | string | Points marqués |
| `player_minutes` | string | Minutes jouées — entier string `"30"` ⚠️ PAS format `"MM:SS"` (observé NBA playoffs 2025) |
| `player_field_goals_made` / `_attempts` | string | `"5"` / `"7"` — ou `"-"` si absent |
| `player_threepoint_goals_made` / `_attempts` | string | idem |
| `player_freethrows_goals_made` / `_attempts` | string | idem |
| `player_total_rebounds` | string | `"5"` ou `"-"` |
| `player_defense_rebounds` | string | `""` ou valeur |
| `player_offence_rebounds` | string | `""` ou valeur |
| `player_assists` | string | `"1"` ou `"-"` |
| `player_steals` | string | `""` ou valeur |
| `player_blocks` | string | `""` ou valeur |
| `player_turnovers` | string | `""` ou valeur |
| `player_personal_fouls` | string | `""` ou valeur |
| `player_plus_minus` | string / null | `"+15"`, `"-3"` ou `null` |
| `player_position` | string / null | `"F"`, `"C"`, `"G"` ou `null` |
| `player_oncourt` | string / null | `"True"` / `"False"` (string) ou `null` |

⚠️ **Deux conventions pour "donnée manquante"** : `"-"` (tiret) ET `""` (vide) coexistent. Ne jamais traiter `"-"` comme zéro.

---

## TENNIS

### met=Fixtures / met=Livescore — Champs complets

Le tennis utilise une structure **fondamentalement différente** : pas d'équipes home/away, mais deux joueurs.

| Champ | Type | Description |
|---|---|---|
| `event_first_player` | string | ⚠️ PAS `event_home_team` |
| `first_player_key` | int | ⚠️ PAS `home_team_key` |
| `event_second_player` | string | ⚠️ PAS `event_away_team` |
| `second_player_key` | int | ⚠️ PAS `away_team_key` |
| `event_final_result` | string | Nombre de sets gagnés `"2 - 0"` — PAS le score de chaque set. `"-"` si à venir |
| `event_game_result` | string | Score du jeu en cours pendant le live ex: `"30 - 40"`. `"-"` si terminé ou à venir |
| `event_serve` | string / null | `"First Player"` / `"Second Player"` pendant le live, `null` sinon |
| `event_winner` | string / null | `"First Player"` / `"Second Player"` si terminé, `null` sinon |
| `event_first_player_logo` | string / null | URL logo joueur — souvent `null` pour petits tournois |
| `event_second_player_logo` | string / null | idem |
| `event_qualification` | string | `"True"` / `"False"` — qualifier si `"True"` |
| `country_name` | string | ⚠️ Circuit, PAS un pays — ex: `"Atp Singles"`, `"Wta Singles"`, `"Itf Men Singles"` |
| `scores` | array | Voir sous-structure |
| `statistics` | array | Voir sous-structure |
| `pointbypoint` | array | Voir sous-structure |

Champs **absents en tennis** (présents en football) :
`event_home/away_team`, `home/away_team_key`, `event_halftime_result`, `event_ft_result`, `event_penalty_result`, `event_stadium`, `event_referee`, `event_home/away_formation`, `league_logo`, `country_logo`, `event_country_key`, `fk_stage_key`, `stage_name`, `league_group`, `goalscorers`, `substitutes`, `cards`, `vars`

### Valeurs de `event_status` — Tennis

| Valeur | Signification |
|---|---|
| `""` / `"NS"` | Programmé |
| `"Set 1"` … `"Set 5"` | Set en cours |
| `"Finished"` | Terminé |
| `"Retired"` | Abandon d'un joueur |
| `"W/O"` | Walkover (forfait avant match) |
| `"Postponed"` | Reporté |
| `"Cancelled"` | Annulé |

### Lire un match tennis en live

```
event_final_result : "1 - 1"      → sets gagnés (1 set chacun)
event_status       : "Set 3"      → set en cours
event_game_result  : "30 - 40"    → score du jeu en cours (notation tennis)
event_serve        : "First Player"
scores             : [
  {score_first: "6", score_second: "2", score_set: "1"},  ← Set 1 terminé
  {score_first: "3", score_second: "6", score_set: "2"},  ← Set 2 terminé
  {score_first: "1", score_second: "1", score_set: "3"},  ← Set 3 en cours (jeux)
]
```

### Sous-structure tennis : `scores`

Array d'objets, un par set joué ou commencé.

| Champ | Type | Description |
|---|---|---|
| `score_first` | string | Jeux gagnés par le premier joueur dans ce set |
| `score_second` | string | Jeux gagnés par le second joueur |
| `score_set` | string | Numéro du set `"1"`, `"2"`, `"3"`… |

**Notation tie-break :** quand un set se joue au tie-break, `score_first` ou `score_second` contient un nombre décimal. Le chiffre entier = jeux gagnés (toujours 7 en TB classique), la partie décimale = score du **perdant** au tie-break.

```
score_first: "7.7"  → vainqueur : 7 jeux, perdant : 7 pts TB → 7-6 (7) en faveur du joueur 1
score_first: "6.3"  → vainqueur : 6 jeux, perdant : 3 pts TB → 6-3 ... non, ici cas super-TB
```

> Pattern de lecture : `parseInt(score_first)` = jeux du gagnant, `parseFloat(score_first) % 1 * 10` = score TB du perdant.

**Pendant un match LIVE :**
- Tous les sets sauf le dernier sont **terminés** — leur score est définitif
- Le **dernier élément** de `scores` est le set **en cours** — `score_first`/`score_second` = jeux gagnés jusqu'ici dans ce set (score partiel)
- `event_game_result` donne le score du **jeu en cours** à l'intérieur de ce set (`"30 - 40"`)
- `event_status` donne le set en cours (`"Set 2"`, `"Set 3"`…)

```typescript
// Lire les sets correctement pendant le live
const completedSets = scores.slice(0, -1);   // sets terminés, scores définitifs
const currentSet   = scores[scores.length - 1]; // set en cours, score partiel
```

⚠️ **Piège 1 — match à venir** : `scores` contient `[{score_first: "0", score_second: "0", score_set: "1"}]`. Toujours vérifier `event_status === ""` avant de lire les scores.

⚠️ **Piège 2 — sets non joués (match terminé)** : un match fini `"2 - 0"` retourne **5 entrées** (Set 1 → 5), les sets 3-4-5 étant des fantômes `{score_first: "0", score_second: "0"}`. Règle de filtrage — ignorer tout set où les deux scores valent `"0"` (impossible comme score réel en tennis) :

```typescript
const realSets = scores.filter(s => !(s.score_first === '0' && s.score_second === '0'));
// Ou : dériver du nombre de sets joués via event_final_result
const [p1Sets, p2Sets] = event_final_result.split(' - ').map(Number);
const setsPlayed = p1Sets + p2Sets;
const realSets = scores.slice(0, setsPlayed);
```

### Sous-structure tennis : `statistics`

Structure **par joueur et par période** — très différente du football/basket.

| Champ | Type | Description |
|---|---|---|
| `player_key` | int | `first_player_key` ou `second_player_key` |
| `period` | string | `"match"`, `"set1"`, `"set2"`… |
| `type` | string | Catégorie : `"Service"`, `"Return"`, `"Points"`, `"Games"` |
| `name` | string | Nom de la stat |
| `value` | string | Valeur ex: `"5"`, `"56%"`, `"187 km/h"` |
| `won` | int / null | Numérateur si ratio |
| `total` | int / null | Dénominateur si ratio |

Noms exacts observés (observé Roland Garros 2025 — casse exacte) :

**Service** : `"Aces"`, `"Double Faults"`, `"1st Serve Percentage"`, `"1st Serve Points Won"`, `"2nd Serve Points Won"`, `"Break Points Saved"`, `"Average 1st Serve Speed"`, `"Average 2nd Serve Speed"` (km/h — uniquement pour `period="match"`)

**Return** : `"1st Return Points Won"`, `"2nd Return Points Won"`, `"Break Points Converted"`

**Points** : `"Winners"`, `"Unforced Errors"`, `"Net Points Won"`, `"Service Points Won"`, `"Return Points Won"`, `"Total Points Won"`, `"Last 10 Balls"`, `"Match Points Saved"`

**Games** : `"Service Games Won"`, `"Return Games Won"`, `"Total Games Won"`

⚠️ **Champs `won`/`total`** : remplis (int) pour les stats ratios (ex: `1st Serve Points Won → won=32, total=55`), `null` pour les valeurs absolues (Aces, Winners, Double Faults…).

⚠️ **Périodes** : pour un match en 2 sets → périodes `"match"`, `"set1"`, `"set2"`. Chaque stat apparaît 2 fois (une par joueur) × N périodes = N entrées par stat totales.

### Sous-structure tennis : `pointbypoint`

Point par point de chaque jeu, par set. Array d'objets "jeu" :

| Champ | Type | Description |
|---|---|---|
| `set_number` | string | `"Set 1"`, `"Set 2"`, `"Set 1 TieBreak"`… |
| `number_game` | string | Numéro du jeu dans le set |
| `player_served` | string | `"First Player"` ou `"Second Player"` |
| `serve_winner` | string | Vainqueur du jeu |
| `serve_lost` | string / null | Joueur qui a perdu son service (break), `null` si tenu |
| `score` | string | Score de sets à cet instant ex: `"0 - 1"` |
| `points` | array | Points du jeu (absent pour les TieBreaks) |
| `points[].number_point` | string | `"1"`, `"2"`… |
| `points[].score` | string | `"15 - 0"`, `"30 - 15"`, `"40 - 40"`, `"A - 40"`, `" - "` (tiret vide) |
| `points[].break_point` | string / null | `"First Play"` si break point, `null` sinon |
| `points[].set_point` | null | Non implémenté — toujours `null` |
| `points[].match_point` | null | Non implémenté — toujours `null` |

### Livescore tennis — match en cours (observé en réel)

```
event_key          : 12129781
event_status       : "Set 2"           ← set en cours
event_live         : "1"
event_final_result : "0 - 1"           ← sets gagnés (joueur 1 mène 0-1)
event_game_result  : "30 - 30"         ← score du jeu en cours
event_serve        : "Second Player"   ← serveur actuel
event_winner       : null              ← null tant que terminé
event_first_player_logo  : null        ← logos souvent null pour petits tournois
event_second_player_logo : null
country_name       : "Itf Women Doubles"  ← circuit (pas un pays)
scores: [
  {score_first: "4", score_second: "6", score_set: "1"},  ← Set 1 terminé
  {score_first: "2", score_second: "5", score_set: "2"},  ← Set 2 en cours (jeux)
]
pointbypoint: [14 jeux déjà joués — même structure que Fixtures]
```

Champs **identiques** à Fixtures, aucun champ supplémentaire en live. Différences vs match terminé :
- `event_winner : null`
- `event_game_result` : score du jeu en cours (ex: `"30 - 30"`)
- `event_serve` : serveur actuel (ex: `"Second Player"`)
- `scores` : seuls les sets joués sont présents (le set en cours avec score partiel en jeux)
- `pointbypoint` : contient les jeux joués jusqu'à maintenant (pas le jeu en cours)

### met=Countries — Tennis

⚠️ **`met=Countries` en tennis NE retourne PAS la surface des terrains.** Il retourne les **catégories de circuit** (ATP, WTA, ITF, Challenger…).

| `country_key` | `country_name` |
|---|---|
| 265 | Atp Singles |
| 267 | Atp Doubles |
| 266 | Wta Singles |
| 268 | Wta Doubles |
| 281 | Challenger Men Singles |
| 282 | Challenger Men Doubles |
| 272 | Challenger Women Singles |
| 275 | Challenger Women Doubles |
| 270 | Itf Men Singles |
| 264 | Itf Men Doubles |
| 271 | Itf Women Singles |
| 287 | Itf Women Doubles |
| 277 | Boys Singles |
| 279 | Boys Doubles |
| 278 | Girls Singles |
| 280 | Girls Doubles |
| 269 | Mixed Doubles |
| 283–289 | Exhibition (divers formats) |
| 285, 273, 274 | Teams (Men, Women, Mix) |

**La surface (Clay / Hard / Grass) n'est exposée dans aucun endpoint AllSports observé.**

---

## Tableau comparatif inter-sports

| Aspect | Football | Basketball | Tennis |
|---|---|---|---|
| Équipe/joueur 1 | `event_home_team` + `home_team_key` | idem | `event_first_player` + `first_player_key` |
| Équipe/joueur 2 | `event_away_team` + `away_team_key` | idem | `event_second_player` + `second_player_key` |
| Score final | `event_final_result` | idem | idem (nb sets) |
| Score mi-temps | `event_halftime_result` | absent | absent |
| Score 90' | `event_ft_result` | absent | absent |
| Penalties | `event_penalty_result` | absent | absent |
| Score par période | absent (stats only) | `scores.1stQuarter[]` | `scores[].score_set` |
| Score jeu en cours | absent | absent | `event_game_result` |
| Vainqueur explicite | absent | absent | `event_winner` |
| Serveur | absent | absent | `event_serve` |
| Qualification | absent | absent | `event_qualification` |
| Stade | `event_stadium` | absent | absent |
| Arbitre | `event_referee` | absent | absent |
| Formation | `event_home/away_formation` | absent | absent |
| Logo base URL | `/logo/` | `/logo-basketball/` | `/logo-tennis/` |
| Logo ligue | `league_logo` ✅ | absent ❌ | absent ❌ |
| Logo pays | `country_logo` ✅ | absent ❌ | absent ❌ |
| `country_name` | Pays géographique | Pays géographique | Circuit (`"Atp Singles"`) |
| Format `league_season` | `"N-1/N"` | `"N-1/N"` | `"N"` (année seule) |
| Status "à venir" | `""` | `""` | `""` |
| Status "terminé" | `"Finished"` | `"Finished"` / `"After Over Time"` | `"Finished"` |
| Status "live" | string numérique (minute) | string numérique (min. dans quart) | `"Set 1"` … `"Set 5"` |
| `event_live` | string `"0"` / `"1"` | idem | idem |
| goalscorers | ✅ | absent | absent |
| substitutes | ✅ | absent | absent |
| cards | ✅ | absent | absent |
| vars | ✅ (souvent vide) | absent | absent |
| statistics | `{type, home, away}` ~23 types | `{type, home, away}` 4 types | `{player_key, period, type, name, value, won, total}` |
| lineups.player key | `player_key` | `player_id` ⚠️ | absent |
| lineups.coaches | ✅ (`"coache"` typo) | absent | absent |
| player_statistics | absent | ✅ | absent |
| pointbypoint | absent | absent | ✅ |
| Probabilités | `met=Probabilities` ✅ | non disponible | non disponible |
| Odds | `met=Odds` ✅ | non disponible | non disponible |

---

## Conventions de saison

### Ligues domestiques et compétitions continues

| Sport | Début | Fin | Format `league_season` |
|---|---|---|---|
| Football | Août N-1 | Mai/Juin N | `"N-1/N"` ex: `"2024/2025"` |
| Basketball | Octobre N-1 | Juin/Juillet N | `"N-1/N"` ex: `"2024/2025"` |
| Tennis | Janvier N | Novembre N | `"N"` ex: `"2025"` |

**Paramètre `from` recommandé pour `met=Fixtures` :**
- Football : `${year-1}-08-01`
- Basketball : `${year-1}-10-01`
- Tennis : `${year}-01-01`

### ⚠️ Exception : tournois internationaux football

Les compétitions jouées sur **une seule année civile** utilisent `league_season = "N"` (année seule), pas `"N-1/N"` :

| Type de compétition | Format `league_season` |
|---|---|
| Ligue, championnat domestique | `"N-1/N"` |
| Coupe du Monde, Euro, Copa America, AFCON, Gold Cup… | `"N"` (année du tournoi) |

**Impact sur `isCurrentSeason` (`season.utils.ts`)** : la fonction fait une comparaison stricte `===` entre `league_season` normalisé et `currentSeason(sport)`. Pour football, `currentSeason` retourne toujours `"N-1/N"` — il ne correspond donc jamais à `"N"`. Toute fixture d'un tournoi international sera **silencieusement skippée** tant que BUG-001 n'est pas corrigé.

### Comportement de `isCurrentSeason` par cas

| Cas | Résultat | Raison |
|---|---|---|
| `leagueSeason` absent / null | `true` | fail-open intentionnel |
| Football `"N-1/N"` saison courante | `true` | égalité stricte |
| Football `"N"` (tournoi international) | **`false` ⚠️ BUG-001** | pas de fallback année seule |
| Tennis `"N"` année courante | `true` | égalité stricte |
| Tennis `"N-1/N"` année courante | `true` | fallback `includes(String(year))` |
| Basketball `"N-1/N"` saison courante | `true` | égalité stricte |

---

## Pièges critiques (récap)

1. **`event_live` est une string** (`"0"` / `"1"`), pas un booléen — dans les 3 sports.

2. **`event_status` est polymorphe** : texte fixe (`"Finished"`, `""`) ou string numérique (minute live). Ne pas comparer à des entiers.

3. **`substitutes[].home_scorer` change de type** : objet `{in, out, in_id, out_id}` OU tableau `[]` selon le côté. Vérification `Array.isArray()` obligatoire.

4. **Clé joueur différente** : `player_key` en football vs `player_id` en basketball.

5. **URLs logos différentes** : `/logo/` (football), `/logo-basketball/` (basketball), `/logo-tennis/` (tennis). Présence non garantie (`null` fréquent en tennis/basket).

6. **`scores` tennis — fantômes systématiques** : l'API retourne toujours 5 entrées (Set 1 → 5). Pour un match terminé `"2 - 0"`, les sets 3, 4, 5 ont `{score_first:"0", score_second:"0"}`. Pour un match à venir, le Set 1 a aussi `{0, 0}`. Filtrer impérativement : `scores.filter(s => !(s.score_first === '0' && s.score_second === '0'))`.

7. **`scores` tennis — dernier set = set en cours** : pendant un match LIVE, `realSets[last]` contient un score **partiel** (jeux joués dans le set en cours). `realSets.slice(0, -1)` = sets terminés. `parseInt(score_first)` pour ignorer la notation tie-break décimale.

8. **Notation tie-break tennis** : `score_first: "7.7"` signifie victoire 7-6 au TB, le `.7` = points du **perdant** au tie-break. `parseInt()` donne les jeux gagnés ; `Math.round((parseFloat(v) % 1) * 10)` donne le score TB du perdant.

9. **Deux valeurs "données manquantes" en basketball** : `"-"` et `""` coexistent dans `player_statistics`. Ne pas traiter `"-"` comme `0`.

10. **`met=Odds` retourne un objet** keyed par `matchId` string (pas un array) — seul endpoint avec cette structure.

11. **`coaches` s'écrit `"coache"`** dans les lineups football — typo intentionnelle de l'API.

12. **`country_name` en tennis** = catégorie de circuit (`"Atp Singles"`) — pas un pays géographique.

13. **La surface des terrains tennis** (Clay/Hard/Grass) n'est exposée dans aucun endpoint AllSports.

14. **`league_group`** : `null` en phase sans groupes, string (`"A"`, `"B"`…) en phase de groupes (Coupe du Monde, Champions League).

15. **Doublons lineups basketball** : un même joueur physique peut apparaître deux fois avec des `player_id` différents.

16. **`event_final_result` avant un match** : `""` en football, `"-"` en basketball et tennis.

17. **`withPlayerStats=1` football** : ajoute `player_stats` (pas `player_statistics`), clés `home`/`away` (pas `home_team`/`away_team`). `player_position` est une string catégorie (`"Goalkeepers"`) — différent de `lineups` où c'est un int.

18. **`player_fouls_drawn`** peut être `null` (pas `0`) dans `player_stats` football. Ne pas faire de somme sans vérification.

19. **Deux typos dans l'API football** : `players_minus_goals` (pluriel) et `player_dispossesed` (double `s` manquant).

20. **`met=H2H`** retourne un **objet** `{H2H, firstTeamResults, secondTeamResults}` — pas un array. Les fixtures dans cet objet sont allégées (pas de goalscorers, lineups, statistics).

21. **`met=Standings` tennis** : `place` et `points` sont des **strings** (pas des ints). `league=WTP` pour WTA (pas `WTA`).

22. **`met=Standings` basketball** : `standing_WO` et `standing_LO` (victoires/défaites en OT) valent `-1` quand non applicable — pas `0`.

23. **`met=Standings` tennis** retourne 2 000+ entrées sans pagination — ne pas appeler dans un flux temps réel.

---

## Comportements globaux et limites

**Rate limiting :**

| Plan | Appels/heure |
|---|---|
| Free | 260 |
| Standard | 2 000 |
| Pro | 10 000+ |

Ne pas dépasser 4 appels/min en free pour rester sous la limite. Ne jamais lancer `met=Fixtures` pour toutes les leagues en parallèle.

**Réponses à défensiviser systématiquement :**
```typescript
const results = Array.isArray(res.data?.result) ? res.data.result : [];
// event_final_result vide ou tiret
const score = event_final_result && event_final_result !== '- -' && event_final_result !== '-'
  ? event_final_result : null;
```

**`event_key` unicité** : unique par sport, pas globalement. Toujours scoper par `sport_id` en DB.

**Timezone** : `event_time` est l'heure locale du lieu (sans offset UTC). Approximation acceptée.

**Tennis `event_qualification: "True"`** : matchs de qualification — les exclure si tableau principal uniquement.

---

## Whitelist tennis — league_key vérifiés

> Vérifiés par appel `met=Fixtures` réel. Singles uniquement.

### Grand Chelems

| Tournoi | ATP Singles | WTA Singles |
|---|---|---|
| Australian Open | **1236** | **1237** |
| French Open (Roland Garros) | **2155** | **2156** |
| Wimbledon | **2053** | **1379** |
| US Open | **1217** | **1218** |

### Masters 1000 ATP / WTA 1000

| Tournoi | ATP | WTA | Notes |
|---|---|---|---|
| Indian Wells | **1903** | **1898** | |
| Miami Open | **1928** | **1255** | |
| Monte Carlo | **1970** | — | ATP uniquement |
| Madrid | **2004** | **2003** | |
| Rome | **2011** | **2010** | |
| Canada Toronto | **1531** | **2077** | Années impaires ATP |
| Canada Montréal | **2078** | **1533** | Années paires ATP |
| Cincinnati | **1210** | **1209** | |
| Shanghai | **1667** | — | ATP uniquement |
| Paris Bercy | **1725** | — | ATP uniquement |

⚠️ Canada alterne chaque année — inclure les 4 IDs pour couvrir les deux années.

### NBA

| Compétition | `league_key` |
|---|---|
| NBA (regular season + playoffs) | **766** |

Regular season et playoffs = même `league_key`. `league_round: null` pour tous les matchs — impossible de distinguer les deux phases via l'API. Inférer par date (regular : oct → mi-avril, playoffs : mi-avril → juillet). `season_end` non prédictible (best-of-7) : utiliser fin juillet comme valeur de sécurité.

---

## Détails match — mapping JSONB par sport (US-033)

Référence pour l'implémentation des colonnes JSONB `events_json`, `stats_json`, `scores_json`, `lineups_json` sur `ds_fixtures`.

### Football

| Colonne JSONB | Source AllSports | Notes |
|---|---|---|
| `events_json` | `goalscorers` + `cards` + `substitutes` | Voir sous-structures dédiées ci-dessus |
| `stats_json` | `statistics[]` | `{type, home, away}` — dédupliquer par `type` (doublons fréquents) |
| `lineups_json` | `lineups` | Blob natif — `home_team`/`away_team` avec `starting_lineups`, `substitutes`, `coaches` |

### Basketball

| Colonne JSONB | Source AllSports | Notes |
|---|---|---|
| `events_json` | **null** | Pas d'événements basketball (pas de goalscorers/cards/substitutes style football) |
| `stats_json` | `{team: statistics[], players: player_statistics}` | 17+ stats équipe + stats individuelles complètes |
| `scores_json` | `scores` object | `{1stQuarter, 2ndQuarter, 3rdQuarter, 4thQuarter, OverTime?}` — chaque valeur est `[{score_home, score_away}]` ou `[]` |
| `lineups_json` | `lineups` | `starting_lineups` + `substitutes` — clé joueur : `player_id` (pas `player_key`) |

Structure `stats_json` basketball (observé NBA playoffs 2025) :
```typescript
{
  team: [{ type: "Total Assists", home: "30", away: "19" }, ...],  // 17 types
  players: {
    home_team: [{ player, player_id, player_points, player_minutes /* "30", pas "MM:SS" */, player_assists, player_rebounds, player_blocks, player_steals, player_turnovers, player_plus_minus, player_field_goals_made, player_field_goals_attempts, player_threepoint_goals_made, player_threepoint_goals_attempts, player_freethrows_goals_made, player_freethrows_goals_attempts, player_personal_fouls, player_oncourt /* "False" string */, player_position /* "" souvent vide */ }],
    away_team: [...]
  }
}
```

### Tennis

| Colonne JSONB | Source AllSports | Notes |
|---|---|---|
| `events_json` | **null** | Pas d'événements (sport individuel) |
| `stats_json` | `statistics[]` | Structure par joueur + période : `{player_key, period, type, name, value, won, total}` |
| `scores_json` | `scores[]` | `[{score_first, score_second, score_set}]` — notation tie-break décimale (voir piège #8) |
| `lineups_json` | **null** | Sport individuel — pas d'équipes |

⚠️ `stats_json` tennis n'est PAS `{home, away}` comme foot/basket — c'est structuré par `player_key` et `period` (`"match"`, `"set1"`, `"set2"`…). Champs `won`/`total` null pour valeurs absolues, entiers pour ratios.

Lecture `scores_json` tennis :
```typescript
// Filtrer les sets fantômes (unplayed sets = {0, 0})
const realSets = scores.filter(s => !(s.score_first === '0' && s.score_second === '0'));
// Pendant le live : realSets[last] = set en cours (score partiel en jeux)
const completedSets = realSets.slice(0, -1);
const currentSet   = realSets[realSets.length - 1];
// Tie-break : score_first = "7.7" → parseInt = 7 jeux, (0.7 * 10) = 7 pts TB perdant
```

### Récap par colonne

| Colonne | Football | Basketball | Tennis |
|---|---|---|---|
| `events_json` | ✅ buts + cartons + remplacements | null | null |
| `stats_json` | ✅ ~23 stats `{type, home, away}` | ✅ `{team, players}` | ✅ array par joueur/période |
| `scores_json` | _(non utilisé — scores dans `ds_fixture_scores`)_ | ✅ par quart | ✅ par set |
| `lineups_json` | ✅ 11+11 titulaires + remplaçants | ✅ starting + substitutes | null |

---

## Architecture d'ingestion dans le projet

```
AllSports API
    ↓ AllSportsApiService (data-service/src/allsportsapi/)
RawFixture
    ↓ AdapterRegistry → SportAdapter
    ↓ isCurrentSeason() + season_end cutoff
FixtureUpsertService
    ↓
ds_fixtures (PostgreSQL schéma ds)
```

**Fichiers clés :**
- `data-service/src/allsportsapi/allsportsapi.service.ts` — client HTTP, type `RawFixture`
- `data-service/src/worker/adapters/` — football/basketball/tennis adapters
- `data-service/src/worker/fixture-upsert.service.ts` — upsert central
- `data-service/src/shared/season/season.utils.ts` — `isCurrentSeason()`
- `api/src/modules/admin/admin-competitions.service.ts` — gestion admin + backfill trigger

---

## Backfill lors de l'ajout admin d'une compétition

```
AdminCompetitionsScreen (mobile)
    → POST /admin/competitions          (api, port 3000)
    → INSERT ds_competitions            (Neon DB)
    → POST /admin/backfill/single       (data-service, port 3001)
        → BackfillService.backfillSingle()
        → AllSports getFixturesByLeague()
        → FixtureUpsertService.upsertFixture() × N
        → ds_fixtures
```

### Comportements critiques

**`triggerBackfill` échoue silencieusement :**
Timeout 5 000 ms, erreur `.catch()` swallowed. Si `DATA_SERVICE_URL` non configuré → valeur par défaut `http://localhost:3001` → hors reach en production → 0 fixture sans erreur visible.

**`backfill()` global exclut le tennis :**
`BackfillService.backfill()` hardcode `['FOOTBALL', 'BASKETBALL']`. Seul `backfillSingle()` traite le tennis.

**Bootstrap skippe sans dates de saison :**
`BootstrapCalendarSyncService` skippe toute compétition sans `season_start` ou `season_end`.

**`upsertFixture` skippe si compétition inconnue :**
Si `league_key` AllSports ≠ `external_id` en DB → tous les fixtures ignorés silencieusement.

### Récap causes de 0 fixture après ajout

| Cause | Détectable |
|---|---|
| `isCurrentSeason` rejette le format `"N"` football | Logs data-service : masse de `skipped` |
| `triggerBackfill` timeout / host incorrect | Log API : `Backfill trigger failed` |
| Compétition sans `season_start/season_end` | Log data-service : `missing season dates` |
| `league_key` DB ≠ `league_key` fixtures AllSports | Logs data-service : masse de `skipped` |
