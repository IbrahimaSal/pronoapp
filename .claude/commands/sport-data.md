# /sport-data — Fournisseur de données sportives

Référence exhaustive et vérifiée sur le fournisseur de données sportives du projet. Invoquer pour tout ticket touchant l'ingestion, la synchronisation ou l'affichage de données issues d'une source externe.

**Fournisseur actuel : AllSports API v2**
Base URL : `https://apiv2.allsportsapi.com`
Auth : paramètre query `APIkey`

**Clés (dans `.env`)** :
- `ALLSPORTS_API_KEY` = clé multi-sports (tennis + basketball)
- `ALLSPORTS_FOOTBALL_KEY` = clé football (abonnement séparé)

> ⚠️ Toutes les valeurs de champs ci-dessous ont été vérifiées par appel API réel le 2026-05-17.

---

## Endpoints par sport

| Sport | Path | `met` disponibles |
|---|---|---|
| Football | `/football/` | `Leagues`, `Fixtures`, `Livescore`, `Standings`, `Topscorers`, `Teams`, `Players`, `H2H`, `Odds`, `FullOdds`, `Probabilities`, `Comments`, `Videos`, `Countries` |
| Basketball | `/basketball/` | `Leagues`, `Fixtures`, `Livescore`, `Standings`, `Teams`, `Players`, `H2H` |
| Tennis | `/tennis/` | `Leagues`, `Fixtures`, `Livescore`, `Standings`, `Players`, `H2H`, `Countries` |

---

## Paramètres communs et utiles

| Paramètre | Type | Sports | Description |
|---|---|---|---|
| `leagueId` | int | Tous | Filtre sur une compétition |
| `matchId` | int | Tous | **Un seul match** par `event_key` — aucun `from`/`to` requis |
| `from` / `to` | YYYY-MM-DD | Tous | Plage de dates (requis si `met=Fixtures` sans `matchId`) |
| `timezone` | string | Tous | `"Europe/Paris"` — ajuste `event_time` dans le fuseau demandé |
| `withPlayerStats` | `1` | Football, Basketball | Inclut les stats joueur par joueur dans chaque fixture |
| `teamId` | int | Football, Basketball | Filtre sur une équipe (`met=Fixtures`, `met=Players`) |
| `playerId` | int | Football, Tennis | Filtre par joueur (`met=Fixtures` tennis) |
| `countryId` | int | Football | Filtre sur un pays (`met=Leagues`, `met=Countries`) |
| `firstTeamId` / `secondTeamId` | int | Football, Basketball | Pour `met=H2H` |
| `firstPlayerId` / `secondPlayerId` | int | Tennis | Pour `met=H2H` tennis |
| `league` | string | Tennis | `"ATP"` ou `"WTP"` — pour `met=Standings` tennis uniquement |

**`matchId` — usage critique pour US-026 MatchDetailScreen** :
```
GET /football/?met=Fixtures&matchId=1409711&APIkey=...
```
- Retourne un tableau avec **un seul élément** (le match demandé)
- Inclut les goalscorers, cards, substitutes, statistics, lineups
- Utilisé pour le fetch on-demand d'un match terminé ou en cours depuis la DB (la DB stocke `external_id` = `event_key`)
- Ne jamais utiliser `from`/`to` si `matchId` est connu — plus rapide et moins de quota consommé

---

## `met=Leagues` — Toutes les compétitions d'un sport

**Params** : aucun (hors `APIkey`)

**Réponse** :
```json
{
  "success": 1,
  "result": [
    {
      "league_key": 152,
      "league_name": "Premier League",
      "country_name": "England",
      "league_logo": "https://apiv2.allsportsapi.com/logo/logo_leagues/152_premier-league.png",
      "country_logo": "https://apiv2.allsportsapi.com/logo/logo_country/44_england.png"
    }
  ]
}
```

**Disponibilité des logos par sport** :
- Football : `league_logo` disponible pour la majorité des ligues majeures ✅
- Basketball : `league_logo` **absent** (toujours `null`) — vérifié sur NBA (league_key 766) ❌
- Tennis : `league_logo` **absent** (toujours `null`) — vérifié sur toutes les ligues ❌

**Comportement critique** :
- Retourne TOUTES les compétitions (9963 ligues tennis, des centaines pour football). Pas de pagination.
- Tennis : chaque tournoi génère N entrées (une par tableau : ATP Singles, WTA Singles, Doubles…). `country_name` contient le type de tableau, pas le pays.
- Toujours vérifier : `Array.isArray(res.data?.result) ? res.data.result : []`

---

## Structure Fixtures — Football

**Params** : `leagueId`, `from` (YYYY-MM-DD), `to` (YYYY-MM-DD)

```json
{
  "event_key": 1409711,
  "event_date": "2025-05-20",
  "event_time": "21:00",
  "event_home_team": "Manchester City",
  "home_team_key": 80,
  "event_away_team": "AFC Bournemouth",
  "away_team_key": 3071,
  "event_halftime_result": "2 - 0",
  "event_final_result": "3 - 1",
  "event_ft_result": "3 - 1",
  "event_penalty_result": "",
  "event_status": "Finished",
  "country_name": "England",
  "league_name": "Premier League",
  "league_key": 152,
  "league_round": "Round 37",
  "league_season": "2024/2025",
  "event_live": "0",
  "event_stadium": "Etihad Stadium (Manchester)",
  "event_referee": "T. Bramall",
  "home_team_logo": "https://apiv2.allsportsapi.com/logo/80_manchester-city.jpg",
  "away_team_logo": "https://apiv2.allsportsapi.com/logo/3071_afc-bournemouth.jpg",
  "event_country_key": 44,
  "league_logo": "https://apiv2.allsportsapi.com/logo/logo_leagues/152_premier-league.png",
  "country_logo": "https://apiv2.allsportsapi.com/logo/logo_country/44_england.png",
  "event_home_formation": "4-2-3-1",
  "event_away_formation": "4-2-3-1",
  "fk_stage_key": 6,
  "stage_name": "Current",
  "league_group": null,
  "goalscorers": [...],
  "substitutes": [...],
  "cards": [...],
  "vars": { "home_team": [], "away_team": [] }
}
```

**⚠️ Pièges champs football** :
- `home_team_key` et `away_team_key` — **PAS** `event_home_team_key` / `event_away_team_key`
- `home_team_logo` et `away_team_logo` — **PAS** `event_home_logo` (le préfixe `event_` est absent)
- `substitutes` — **PAS** `substitutions`
- `event_status: "Finished"` pour un match terminé — **PAS** `"FT"`
- `event_final_result: "- -"` si le match n'a pas encore eu lieu

**`event_status` football — valeurs vérifiées** :

| Valeur | Signification |
|---|---|
| `""` / `"NS"` / `"Not Started"` | Programmé (avant coup d'envoi) |
| `"1"` … `"90"` | Minute en cours (string numérique) |
| `"90+2"` | Temps additionnel |
| `"HT"` | Mi-temps |
| `"ET"` | Prolongations |
| `"Pen."` | Tirs au but |
| `"Finished"` | Terminé (temps réglementaire) |
| `"After ET"` | Terminé après prolongations |
| `"Finished AET"` | Terminé après prolongations |
| `"Cancelled"` | Annulé |
| `"Postponed"` | Reporté |
| `"Suspended"` | Suspendu |
| `"Interrupted"` | Interrompu |
| `"Abandoned"` | Abandonné |
| `"Awarded"` | Résultat sur tapis vert |
| `"After Penalties"` | Terminé aux tirs au but |

**Livescore football** : mêmes champs + `event_live: "1"`. Les logos (`home_team_logo`, `league_logo`) sont présents dans le livescore ✅

---

### Lire le résultat football : quel champ utiliser ?

| Champ | Contenu | Quand l'utiliser |
|---|---|---|
| `event_halftime_result` | Score à la mi-temps | Pronostic mi-temps |
| `event_ft_result` | Score à la fin des **90 minutes** (sans AET ni pen.) | Pronostic score exact en championnat |
| `event_final_result` | Score **définitif** (après AET ou pen. si applicable) | Pronostic vainqueur, score final coupe |
| `event_penalty_result` | Score des tirs au but ex: `"3 - 2"` — vide si aucun | Détecter les tirs au but |

**Logique de scoring** :
- Championnat (pas d'AET) : `event_ft_result === event_final_result` — utiliser l'un ou l'autre
- Coupe avec AET : `event_ft_result = "1 - 1"`, `event_final_result = "2 - 1"` — le résultat de 90min est dans `event_ft_result`
- Coupe avec tirs au but : `event_ft_result = "0 - 0"`, `event_penalty_result = "3 - 2"`, `event_final_result = "1 - 0"` — `event_final_result` indique le vainqueur (1-0), `event_penalty_result` donne le score des tirs

**Détecter le type de fin** :
```typescript
const isAET = event_status === 'After ET' || event_status === 'Finished AET';
const isPen = event_penalty_result !== '';
const wentBeyond90 = event_ft_result !== event_final_result || isPen;
```

---

### Événements intra-match football

#### Goalscorers
```json
{
  "time": "76",
  "home_scorer": "B. Mbeumo",
  "home_scorer_id": "1339054678",
  "home_assist": "B. Fernandes",
  "home_assist_id": "3653582633",
  "away_scorer": "",
  "away_scorer_id": "",
  "away_assist": "",
  "away_assist_id": "",
  "score": "3 - 1",
  "info": "",
  "info_time": "2nd Half"
}
```

| Champ | Valeurs possibles de `info` | Signification |
|---|---|---|
| `info: ""` | — | But normal |
| `info: "Penalty"` | — | Pénalty transformé |
| `info: "home"` | — | But contre son camp crédité à l'équipe domicile — `home_scorer` et `away_scorer` sont tous deux vides, aucun joueur identifié |

**Pattern de lecture** :
- Si `home_scorer !== ""` → but du joueur domicile
- Si `away_scorer !== ""` → but du joueur extérieur
- Si les deux sont vides + `info: "home"` → but contre son camp (CSC) en faveur de l'équipe domicile
- `score` = score du match **après** ce but (utile pour reconstituer la chronologie)

#### Cards
```json
{
  "time": "78",
  "home_fault": "Casemiro",
  "home_player_id": "2593939520",
  "away_fault": "",
  "away_player_id": "",
  "card": "yellow card",
  "info": "",
  "info_time": "2nd Half"
}
```
Valeurs de `card` vérifiées : `"yellow card"`, `"red card"`. Un 2ème carton jaune est probablement encodé comme `"red card"` directement.

#### Substitutes
⚠️ La structure réutilise le même conteneur que les goalscorers avec `score: "substitution"`. `home_scorer` et `away_scorer` deviennent des **objets** (et non des chaînes).

```json
{
  "time": "70",
  "score": "substitution",
  "home_scorer": [],
  "away_scorer": { "in": "D. Bakwa", "out": "O. Hutchinson", "in_id": 1017549176, "out_id": 1636216422 },
  "info_time": "2nd Half"
}
```
- Substitution domicile : `home_scorer = {in, out, in_id, out_id}`, `away_scorer = []`
- Substitution extérieur : `away_scorer = {in, out, in_id, out_id}`, `home_scorer = []`

---

## Structure Fixtures — Basketball

```json
{
  "event_key": 202597,
  "event_date": "2025-06-23",
  "event_time": "02:00",
  "event_home_team": "Oklahoma City Thunder",
  "home_team_key": 9,
  "event_away_team": "Indiana Pacers",
  "away_team_key": 22,
  "event_final_result": "103 - 91",
  "event_quarter": "",
  "event_status": "Finished",
  "country_name": "USA",
  "league_name": "NBA",
  "league_key": 766,
  "league_round": null,
  "league_season": "2025/2026",
  "event_live": "0",
  "event_home_team_logo": "https://apiv2.allsportsapi.com/logo-basketball/9_oklahoma_city_thunder.jpg",
  "event_away_team_logo": "https://apiv2.allsportsapi.com/logo-basketball/22_indiana_pacers.jpg",
  "scores": {
    "1stQuarter": [{ "score_home": "25", "score_away": "22" }],
    "2ndQuarter": [{ "score_home": "22", "score_away": "20" }],
    "3rdQuarter": [{ "score_home": "28", "score_away": "24" }],
    "4thQuarter": [{ "score_home": "28", "score_away": "25" }]
  }
}
```

**⚠️ Pièges champs basketball** :
- `event_home_team_logo` et `event_away_team_logo` — **avec** le préfixe `event_` (contrairement au football)
- `scores` est un **objet** avec clés `"1stQuarter"`, `"2ndQuarter"`, `"3rdQuarter"`, `"4thQuarter"`, `"OverTime"` — **PAS un tableau**
- Chaque valeur de `scores` est un tableau d'un seul objet `{ score_home, score_away }` (chaînes, pas nombres)
- `league_logo` : **absent** pour basketball (`null` toujours) — logos équipes présents eux (`event_home_team_logo`)

**`event_status` basketball — valeurs vérifiées** :

| Valeur | `event_quarter` | Signification |
|---|---|---|
| `""` / `"NS"` | `""` | Programmé |
| `"6"` (minute dans le quart) | `"3rd Quarter"` | **En cours** — `event_status` = minute du quart courant, `event_quarter` = label |
| `"HT"` | `"Half Time"` | Mi-temps |
| `"OT"` | `"Over Time"` | Prolongation |
| `"Finished"` | `""` | Terminé |
| `"After OT"` | `""` | Terminé après prolongation |
| `"Postponed"` | — | Reporté |
| `"Cancelled"` | — | Annulé |

**⚠️ Piège critique basketball** : pendant un match en cours, `event_status` n'est **PAS** `"Q1"` / `"Q2"` / `"Q3"` / `"Q4"`. C'est le **numéro de minute dans le quart** (ex: `"6"`). Le quart courant est dans `event_quarter` (ex: `"3rd Quarter"`).

### Lire les scores basketball en live

`scores` est un objet avec les clés `"1stQuarter"`, `"2ndQuarter"`, `"3rdQuarter"`, `"4thQuarter"`, et éventuellement `"OverTime"`. Chaque valeur est un tableau contenant un objet `{score_home, score_away}` (chaînes).

- Quart **terminé** → tableau avec le score final du quart : `[{"score_home": "28", "score_away": "24"}]`
- Quart **en cours** → tableau avec le score partiel du quart (mis à jour en live) : `[{"score_home": "6", "score_away": "2"}]`
- Quart **pas encore commencé** → tableau vide : `[]`

```typescript
// Lire le score total : event_final_result
// Lire un quart spécifique :
const q3 = scores['3rdQuarter']?.[0]; // {score_home: '14', score_away: '21'}
// Savoir si le match est en overtime :
const inOT = event_quarter?.toLowerCase().includes('over');
```

---

## Structure Fixtures — Tennis

**⚠️ Le tennis est fondamentalement différent des deux autres sports.**

```json
{
  "event_key": 12035269,
  "event_date": "2025-05-20",
  "event_time": "10:10",
  "event_first_player": "T. Barrios Vera",
  "first_player_key": 396,
  "event_second_player": "L. Pavlovic",
  "second_player_key": 2103,
  "event_final_result": "2 - 0",
  "event_game_result": "-",
  "event_serve": null,
  "event_winner": "First Player",
  "event_status": "Finished",
  "country_name": "Atp Singles",
  "league_name": "French Open",
  "league_key": 2155,
  "league_round": "French Open - Quarter-finals",
  "league_season": "2025",
  "event_live": "0",
  "event_first_player_logo": "https://apiv2.allsportsapi.com/logo-tennis/396_t-barrios.jpg",
  "event_second_player_logo": "https://apiv2.allsportsapi.com/logo-tennis/2103_l-pavlovic.jpg",
  "event_qualification": "False",
  "scores": [
    { "score_first": "6", "score_second": "4", "score_set": "1" },
    { "score_first": "6", "score_second": "2", "score_set": "2" }
  ],
  "pointbypoint": [...],
  "statistics": [...]
}
```

**Pendant un match live** :
```json
{
  "event_status": "Set 2",
  "event_final_result": "1 - 0",
  "event_game_result": "0 - 0",
  "event_serve": "First Player",
  "event_winner": null,
  "event_live": "1",
  "scores": [{ "score_first": "6", "score_second": "4", "score_set": "1" }]
}
```

**⚠️ Pièges champs tennis** :
- `event_first_player` / `event_second_player` — **PAS** `event_home_team` / `event_away_team`
- `first_player_key` / `second_player_key` — **PAS** `home_team_key`
- `event_first_player_logo` / `event_second_player_logo` — **PAS** `home_team_logo`
- `country_name` = type de tableau (`"Atp Singles"`, `"Wta Singles"`, `"Atp Doubles"`…) — **PAS** un pays
- `event_final_result` = nombre de sets gagnés (`"2 - 0"`), pas le score de chaque set
- `scores` = **tableau** de sets `[{score_first, score_second, score_set}]` — seuls les sets terminés sont présents
- `event_game_result` = score du jeu en cours pendant le live
- `event_serve` = serveur courant (`"First Player"` / `"Second Player"`) ou `null`
- `event_winner` = `"First Player"` / `"Second Player"` si terminé, `null` sinon
- `event_qualification: "True"/"False"` — exclure `"True"` pour les tableaux principaux
- Logos joueurs : disponibles pour les joueurs connus (`event_first_player_logo`) — mais souvent `null` pour les petits tournois

### Lire un match tennis en live

```
event_final_result : "1 - 1"   → sets gagnés (1 set chacun)
event_status       : "Set 3"   → set en cours
event_game_result  : "30 - 40" → score du jeu en cours (notation tennis)
event_serve        : "First Player" → qui sert
scores             : [
  {score_first: "6", score_second: "2", score_set: "1"},  ← Set 1 terminé
  {score_first: "3", score_second: "6", score_set: "2"},  ← Set 2 terminé
  {score_first: "1", score_second: "1", score_set: "3"},  ← Set 3 en cours (games)
]
```

**Pattern de lecture** :
- Score du match : `event_final_result` (sets gagnés)
- Set en cours : dernier élément de `scores` (le score est partiel, en jeux)
- Jeu en cours : `event_game_result` en notation tennis (`"0 - 0"`, `"15 - 0"`, `"30 - 40"`, `"40 - 40"`)
- Tie-break en cours : `event_game_result` affiche le score du tie-break (`"6 - 7"` etc.)
- Serveur actuel : `event_serve` (`"First Player"` ou `"Second Player"`)

**`event_status` tennis — valeurs vérifiées** :

| Valeur | Signification |
|---|---|
| `""` / `"NS"` | Programmé |
| `"Set 1"` / `"Set 2"` / `"Set 3"` / `"Set 4"` / `"Set 5"` | Set en cours |
| `"Finished"` | Terminé |
| `"Retired"` | Abandon d'un joueur |
| `"W/O"` | Walkover (forfait avant match) |
| `"Postponed"` | Reporté |
| `"Cancelled"` | Annulé |

---

## Whitelist tennis — league_key vérifiés (audit 2026-05-17)

> Ces IDs ont été vérifiés par appel `met=Fixtures&from=2025-01-01&to=2025-12-31`. Ils correspondent aux tableaux **Singles** uniquement.

### Grand Chelems

| Tournoi | ATP Singles | WTA Singles |
|---|---|---|
| Australian Open | **1236** | **1237** |
| French Open (Roland Garros) | **2155** | **2156** |
| Wimbledon | **2053** | **1379** |
| US Open | **1217** | **1218** |

### Masters 1000 ATP / WTA 1000

| Tournoi | ATP Singles | WTA Singles | Notes |
|---|---|---|---|
| Indian Wells | **1903** | **1898** | |
| Miami Open | **1928** | **1255** | |
| Monte Carlo | **1970** | — | ATP uniquement |
| Madrid | **2004** | **2003** | |
| Rome (Internazionali BNL) | **2011** | **2010** | |
| Canada — Toronto | **1531** | **2077** | Années impaires (ATP 2025) |
| Canada — Montréal | **2078** | **1533** | Années paires (ATP 2024) |
| Cincinnati | **1210** | **1209** | |
| Shanghai | **1667** | — | ATP uniquement (pas de WTA depuis 2019) |
| Paris (Rolex Paris Masters) | **1725** | — | ATP uniquement |

**⚠️ Canada alterne chaque année** : en 2025 ATP Toronto (1531) + WTA Montréal (1533). En 2024 ATP Montréal (2078) + WTA Toronto (2077). La whitelist doit inclure les **4 IDs** pour couvrir les deux années.

### Tableaux Doubles (référence)

| Tournoi | ATP Doubles | WTA Doubles |
|---|---|---|
| Australian Open | 1238 | 1234 |
| French Open | 2157 | 2158 |
| Wimbledon | 1380 | 1381 |
| US Open | 1219 | 1220 |
| Indian Wells | 1253 | 1254 |
| Monte Carlo | 1262 | — |

### Identifiant NBA

| Compétition | league_key |
|---|---|
| NBA | **766** |
| WNBA | 773 |
| NBA G League | 981 |
| NBA Cup (In-Season Tournament) | 10078 |

**Regular season et playoffs NBA = même `league_key: 766`**. AllSports ne distingue pas les deux phases — `league_round: null` pour tous les matchs (regular season + playoffs confondus). Pas de moyen natif de détecter le stade via l'API. Pour distinguer : inférer par date (regular season Oct→mi-avril, playoffs mi-avril→juin).

**⚠️ `season_end` NBA non prédictible** : le format best-of-7 à chaque tour des playoffs rend la date de fin inconnue à l'avance. Les fixtures AllSports ne couvrent que les matchs déjà programmés — les matchs suivants d'une série ne sont ajoutés qu'au fil des résultats. Stocker `season_end = 30 juin` comme valeur de sécurité couvrant le pire cas (Finals Game 7 fin juin). C'est la seule compétition trackée avec ce comportement — football (ligues + coupes) et tennis ont des dates de fin fixes connues à l'avance.

---

## Notre mapping interne (AllSports → DB)

### Football & Basketball

| Table DB | Champ DB | Champ AllSports | Transformation |
|---|---|---|---|
| `ds_competitions` | `external_id` | `league_key` | `String(league_key)` |
| `ds_competitions` | `name` | `league_name` | direct |
| `ds_competitions` | `country` | `country_name` | direct (pour foot/basket — PAS tennis) |
| `ds_competitions` | `logo_url` | `league_logo` | direct — null pour basketball |
| `ds_fixtures` | `external_id` | `event_key` | `String(event_key)` |
| `ds_fixtures` | `home_name` | `event_home_team` | direct |
| `ds_fixtures` | `away_name` | `event_away_team` | direct |
| `ds_fixtures` | `home_logo` | `home_team_logo` | direct (sans préfixe `event_` pour football) |
| `ds_fixtures` | `away_logo` | `away_team_logo` | idem |
| `ds_fixtures` | `scheduled_at` | `event_date` + `event_time` | `new Date(event_date + 'T' + event_time + ':00')` |
| `ds_fixtures` | `status` | `event_status` | via adapter |
| `ds_fixtures` | `home_score` | `event_final_result` | `parseInt(split(' - ')[0])` — null si `"- -"` |
| `ds_fixtures` | `away_score` | `event_final_result` | `parseInt(split(' - ')[1])` — null si `"- -"` |
| `ds_fixtures` | `matchday` | `event_round` | `parseInt(replace(/\D/g, ''))` — null si NaN |
| `ds_fixtures` | `round` | `event_round` | raw string |

**⚠️ Basketball** : `event_home_team_logo` (avec `event_`) contrairement au football (`home_team_logo`).

### Tennis

| Table DB | Champ DB | Champ AllSports | Transformation |
|---|---|---|---|
| `ds_competitions` | `external_id` | `league_key` | `String(league_key)` |
| `ds_competitions` | `name` | `league_name` | direct |
| `ds_competitions` | `country` | `country_name` | ⚠️ Contient le type de tableau ("Atp Singles") — stocker ou ignorer |
| `ds_competitions` | `logo_url` | — | toujours null pour le tennis |
| `ds_fixtures` | `external_id` | `event_key` | `String(event_key)` |
| `ds_fixtures` | `home_name` | `event_first_player` | direct |
| `ds_fixtures` | `away_name` | `event_second_player` | direct |
| `ds_fixtures` | `home_logo` | `event_first_player_logo` | direct — souvent null |
| `ds_fixtures` | `away_logo` | `event_second_player_logo` | direct — souvent null |
| `ds_fixtures` | `home_score` | `event_final_result` | sets gagnés par joueur 1 |
| `ds_fixtures` | `away_score` | `event_final_result` | sets gagnés par joueur 2 |
| `ds_fixtures` | `matchday` | — | null (pas de journée en tennis) |
| `ds_fixtures` | `round` | `league_round` | raw string ex: "French Open - Quarter-finals" |

---

## Table de mapping `event_status` → `FixtureStatus`

| `event_status` | Sport | Notre `FixtureStatus` |
|---|---|---|
| `""` / `"NS"` / `"Not Started"` | Tous | `SCHEDULED` |
| Minute numérique `"1"`…`"90+"` | Football | `LIVE` |
| `"HT"` / `"ET"` / `"Pen."` | Football | `LIVE` |
| Minute numérique dans le quart | Basketball | `LIVE` (identifier via `event_quarter != ""`) |
| `"HT"` / `"OT"` | Basketball | `LIVE` |
| `"Set 1"`…`"Set 5"` | Tennis | `LIVE` |
| `"Finished"` | Tous | `FINISHED` |
| `"After ET"` / `"Finished AET"` / `"After Penalties"` | Football | `FINISHED` |
| `"After OT"` | Basketball | `FINISHED` |
| `"Retired"` / `"W/O"` | Tennis | `FINISHED` |
| `"Cancelled"` / `"Abandoned"` | Tous | `CANCELLED` |
| `"Postponed"` / `"Suspended"` / `"Interrupted"` | Tous | `POSTPONED` |
| `"Awarded"` | Football | `FINISHED` |

**⚠️ Piège** : `"Finished"` (et non `"FT"`) est la valeur réelle pour les 3 sports. Vérifier que les adapters comparent bien à `"Finished"`.

---

## Conventions de saison par sport

| Sport | Début | Fin | `league_season` format | Filtre `isCurrentSeason` |
|---|---|---|---|---|
| Football | Août N-1 | Mai/Juin N | `"2024/2025"` | contient `String(year-1)` |
| Basketball | Octobre N-1 | Juin N | `"2025/2026"` | contient `String(year-1)` |
| Tennis | Janvier N | Novembre N | `"2025"` | égal à `String(year)` |

**Paramètre `from` pour `met=Fixtures`** :
- Football : `${year-1}-08-01`
- Basketball : `${year-1}-10-01`
- Tennis : `${year}-01-01`

---

## met=Probabilities — Football uniquement

**Params** : `leagueId`, `from`, `to` (ou `matchId`)

Retourne les probabilités de victoire pré-match par match. Directement utile pour **US-008** (multiplicateur de cotes).

```json
{
  "event_key": 1409711,
  "event_HW": "65.3",   // % victoire équipe domicile
  "event_D": "18.2",    // % match nul
  "event_AW": "16.5",   // % victoire équipe extérieure
  "event_prob_HW_O25": "72.1",  // % plus de 2.5 buts
  "event_prob_HW_U25": "27.9",  // % moins de 2.5 buts
  "event_prob_BTSYES": "55.0",  // % les deux équipes marquent (BTT)
  "event_prob_BTSNO": "45.0"
}
```

**Mapping vers multiplicateur de cotes** :
- `event_HW` → probabilité domicile → odd implicite = `100 / event_HW`
- Ces probabilités sont fournies **avant le match** — les stocker au moment du seed/sync, pas en live

---

## met=Odds / met=FullOdds — Football uniquement

**Params** : `leagueId`, `from`, `to` (ou `matchId`)

`met=Odds` = cotes pré-match principales. `met=FullOdds` = toutes les cotes disponibles.

```json
{
  "event_key": 1409711,
  "odd_1": "1.40",    // Victoire domicile
  "odd_x": "4.80",    // Nul
  "odd_2": "8.50",    // Victoire extérieure
  "odd_1x": "1.15",   // Double chance domicile-nul
  "odd_2x": "2.10",   // Double chance extérieure-nul
  "odd_12": "1.10",   // Double chance domicile-extérieure
  "odd_over": "1.75", // Plus de 2.5 buts
  "odd_under": "2.00",// Moins de 2.5 buts
  "odd_bts_yes": "1.85", // Les deux équipes marquent
  "odd_bts_no": "2.10"
}
```

**Note** : `met=FullOdds` inclut aussi les cotes asiatiques (handicap, over/under par seuil). Pour US-008, `met=Probabilities` est préférable — il donne des probabilités directement utilisables sans conversion de cotes décimales.

---

## met=H2H — Confrontations directes

**Football / Basketball** :
```
GET /football/?met=H2H&firstTeamId=80&secondTeamId=50&APIkey=...
```

**Tennis** :
```
GET /tennis/?met=H2H&firstPlayerId=396&secondPlayerId=2103&APIkey=...
```

Retourne un tableau de fixtures passées entre les deux équipes/joueurs. Même structure que `met=Fixtures`. Utile pour enrichir l'affichage MatchDetail (US-026).

---

## met=Standings — Classements

**Football** :
```
GET /football/?met=Standings&leagueId=152&APIkey=...
```
Retourne `league_standings` : tableau des équipes avec `standing_place`, `standing_team`, `standing_P` (matchs joués), `standing_W/D/L`, `standing_GF/GA/GD`, `standing_PTS`, `standing_form` (5 derniers résultats).

**Basketball** :
```
GET /basketball/?met=Standings&leagueId=766&APIkey=...
```
Même structure pour NBA (conférences Est/Ouest séparées).

**Tennis** — ⚠️ Syntaxe différente, pas de `leagueId` :
```
GET /tennis/?met=Standings&league=ATP&APIkey=...   ← Classement ATP
GET /tennis/?met=Standings&league=WTP&APIkey=...   ← Classement WTA
```
- `league="ATP"` (pas `"WTA"`) / `league="WTP"` (pas `"WTP"`)... vérifier la valeur exacte — la doc indique `"WTP"` pour WTA
- Retourne le classement mondial ATP/WTA : `player_name`, `player_key`, `player_rank`, `player_country`, `player_points`

---

## met=Countries — Tennis : surface du tournoi

```
GET /tennis/?met=Countries&APIkey=...
```

Retourne la liste des tournois avec leur surface — champ **absent de `met=Leagues`** :

```json
{
  "league_key": 2155,
  "league_name": "French Open",
  "league_surface": "Clay",
  "country_name": "France"
}
```

Valeurs de `league_surface` : `"Clay"`, `"Hard"`, `"Grass"`, `"Carpet"`, `"Indoor Hard"`

**Utilité** : enrichir `ds_competitions` avec la surface pour l'affichage dans le MatchDetail ou les filtres. À appeler une fois et stocker en DB — pas à chaque sync.

---

## met=Players / withPlayerStats — Stats joueurs

**Football — withPlayerStats** :
```
GET /football/?met=Fixtures&matchId=1409711&withPlayerStats=1&APIkey=...
```

Ajoute dans chaque fixture un tableau `players` ou `lineups` avec stats par joueur :
`player_name`, `player_number`, `player_rating`, `player_goals`, `player_assists`, `player_yellow_cards`, `player_red_cards`, `player_minutes_played`, `player_key`

**Basketball — withPlayerStats** :
```
GET /basketball/?met=Fixtures&matchId=202597&withPlayerStats=1&APIkey=...
```

Champs par joueur : `player_name`, `player_number`, `player_points`, `player_rebounds`, `player_assists`, `player_blocks`, `player_steals`, `player_field_goals` (ex: `"8/14"`), `player_three_pointers` (ex: `"2/5"`), `player_free_throws` (ex: `"5/6"`), `player_turnovers`, `player_fouls`, `player_plus_minus`, `player_minutes`

**Tennis** — pas de `withPlayerStats`. Les stats de set sont dans `statistics` (tableau dans chaque fixture) : `Aces`, `Double Faults`, `1st Serve %`, `Winners`, `Unforced Errors`, `Break Points Converted`.

**Note d'usage** : ne pas inclure `withPlayerStats=1` dans les syncs périodiques (coût quota). Réserver aux appels on-demand depuis MatchDetailScreen.

---

## Comportements globaux et limites

**Rate limiting** :
| Plan | Appels/heure | Appels/jour |
|---|---|---|
| Free | **260** | ~6 000 |
| Standard | 2 000 | ~40 000 |
| Pro | 10 000+ | illimité |

⚠️ L'ancienne valeur `~100 req/min` était incorrecte — la limite réelle est **260/heure** en free tier. Pour les backfills, séquentialiser ou ne pas dépasser 4 appels/min pour rester bien en-dessous. Ne pas lancer `met=Fixtures` pour toutes les leagues en parallèle.

**`result: null`** : certains appels retournent `null` au lieu d'un tableau vide. Toujours : `Array.isArray(res.data?.result) ? res.data.result : []`.

**`event_final_result: "- -"`** : match non joué. `parseInt("- -".split(' - ')[0])` = `NaN`. Toujours `|| null`.

**`event_key` unicité** : unique par sport, pas globalement. Notre DB scope par `sport_id`.

**Timezone** : `event_time` est l'heure locale du lieu (sans offset UTC). Approximation acceptée en v1.

**Tennis `event_qualification: "True"`** : matchs de qualification — les exclure pour les tableaux principaux si nécessaire.

---

## Architecture d'ingestion dans le projet

```
AllSports API
    ↓ (AllSportsApiService — data-service/src/allsportsapi/)
RawFixture (type intermédiaire)
    ↓ (AdapterRegistry → SportAdapter par sport)
FixtureUpsertService
    ↓
ds_fixtures (PostgreSQL, schéma ds)
```

**Fichiers clés** :
- `data-service/src/allsportsapi/allsportsapi.service.ts` — client HTTP, type `RawFixture`
- `data-service/src/worker/adapters/adapter.registry.ts` — routing par sport
- `data-service/src/worker/adapters/football.adapter.ts` — parsing football
- `data-service/src/worker/fixture-upsert.service.ts` — upsert central
- `data-service/src/shared/season/season.utils.ts` — `isCurrentSeason()`
- `api/src/modules/admin/admin-competitions.service.ts` — gestion admin + backfill trigger

---

## Démarrage

Identifie le sport concerné, les champs AllSports impliqués, et le sens du flux.

**Guides rapides par ticket** :
- **US-025** (tennis whitelist) : `league_key` vérifiés dans "Whitelist tennis" — whitelist statique, pas d'appel API supplémentaire
- **US-026** (MatchDetailScreen) : utiliser `matchId` pour fetch on-demand; `withPlayerStats=1` pour les stats joueurs; surface depuis `met=Countries` (tennis); H2H depuis `met=H2H`
- **US-008** (multiplicateur de cotes) : `met=Probabilities` → champs `event_HW`, `event_D`, `event_AW` directement utilisables
