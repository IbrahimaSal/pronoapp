# /football-expert — Provider football : football-data.org v4 (freemium)

Référence exhaustive basée sur des appels API réels. Invoquer pour tout ticket touchant l'ingestion ou l'affichage de la donnée football.

**Provider** : football-data.org
**Version API** : v4
**Plan** : Tier One (gratuit, sur token)
**Base URL** : `https://api.football-data.org/v4`
**Auth** : header `X-Auth-Token: <key>`
**Clé** : `FOOTBALL_DATA_API_KEY` dans `data-service/.env`
**Vérification** : appels réels effectués le 2026-06-23

---

## Rate limit observé

| Header retourné | Valeur observée |
|---|---|
| `X-Requests-Available-Minute` | 9 (sur 10) |
| `X-RequestCounter-Reset` | 60 (secondes) |
| `X-API-Version` | v4 |

→ **10 appels/minute maximum**, reset glissant à 60 s. Pas de cap quotidien explicite. En pratique ≈ 14 000 appels/jour.

**Règle d'or** : ne jamais lancer plus de 6 appels en parallèle. Le polling live consomme 1 appel par sport par cycle.

---

## Compétitions accessibles (Tier One)

Les 12 codes utilisables en freemium :

| Code | Nom | Pays | Saison courante (id) |
|---|---|---|---|
| `PL` | Premier League | England | 2502 |
| `ELC` | Championship | England | — |
| `BL1` | Bundesliga | Germany | — |
| `FL1` | Ligue 1 | France | — |
| `PD` | Primera Division (La Liga) | Spain | — |
| `SA` | Serie A | Italy | — |
| `DED` | Eredivisie | Netherlands | — |
| `PPL` | Primeira Liga | Portugal | — |
| `BSA` | Campeonato Brasileiro Série A | Brazil | — |
| `CL` | UEFA Champions League | Europe | — |
| `EC` | European Championship | Europe | — |
| `WC` | FIFA World Cup | World | — |

**Note saisons** : le format `season` accepté en query est l'**année de début** (ex: `?season=2026` = saison 2026-2027). Les compétitions à une seule année civile (Euro, World Cup) utilisent simplement l'année (`?season=2024`).

---

## Endpoints utilisables

| Endpoint | But | Usage |
|---|---|---|
| `GET /competitions` | Liste des compétitions | Bootstrap : récupérer les codes + saison courante |
| `GET /competitions/{code}` | Détail compétition | Récupérer `currentSeason.{id,startDate,endDate,currentMatchday}` |
| `GET /competitions/{code}/matches` | Calendrier des matchs | Sync quotidien + catch-up |
| `GET /matches/{id}` | Détail d'un match | Backfill ciblé (ne fournit RIEN de plus que la liste en freemium) |
| `GET /matches?ids=a,b,c` | Bulk fetch matchs | Récupérer plusieurs matchs ; **plafond serveur à vérifier**, batcher par 50 par sécurité |
| `GET /competitions/{code}/standings` | Classement | Affichage classement, type `TOTAL` |
| `GET /competitions/{code}/scorers` | Top buteurs saison | Feature « meilleurs buteurs » |
| `GET /teams/{id}` | Détail équipe (coach seulement) | Récupérer le coach (squad vide en freemium) |

### Paramètres communs sur `/matches` et `/competitions/{code}/matches`

| Param | Format | Description |
|---|---|---|
| `dateFrom` | `YYYY-MM-DD` | Borne basse de la plage (incluse) — **toujours associé à `dateTo`** |
| `dateTo` | `YYYY-MM-DD` | Borne haute (incluse) |
| `date` | `YYYY-MM-DD` | Match d'une date précise |
| `status` | enum | Filtre statut (voir enum ci-dessous) |
| `matchday` | int | Filtre journée |
| `season` | int (année début) | Filtre saison ex: `2025` |
| `ids` | csv | Filtre IDs (uniquement sur `/matches`) |

---

## Structure d'un match (liste ou détail)

Champs **toujours présents** :

| Champ | Type | Description |
|---|---|---|
| `id` | int | ID unique global (pas scopé par compétition) |
| `utcDate` | ISO 8601 UTC | `"2026-08-21T19:00:00Z"` |
| `status` | enum | Voir tableau plus bas |
| `minute` | int / null | Minute en cours pendant `IN_PLAY` |
| `injuryTime` | int / null | Minutes additionnelles |
| `matchday` | int / null | Journée (pour ligues) |
| `stage` | enum | `REGULAR_SEASON`, `GROUP_STAGE`, `LAST_16`, etc. |
| `group` | string / null | `"GROUP_A"` etc. (sinon `null`) |
| `lastUpdated` | ISO 8601 UTC | Horodatage dernière maj |
| `area` | object | `{id, name, code, flag}` — pays/zone |
| `competition` | object | `{id, name, code, type, emblem}` |
| `season` | object | `{id, startDate, endDate, currentMatchday, winner}` |
| `homeTeam` | object | Voir sous-structure |
| `awayTeam` | object | Voir sous-structure |
| `score` | object | Voir sous-structure |
| `referees` | array | `[{id, name, type, nationality}]` — arbitre principal présent en FINISHED |

**Sous-structure `homeTeam` / `awayTeam`** :
| Champ | Type | Présent en freemium ? |
|---|---|---|
| `id` | int | ✅ |
| `name` | string | ✅ |
| `shortName` | string | ✅ |
| `tla` | string | ✅ (Three-Letter Acronym, ex: `"ARS"`) |
| `crest` | string (URL) | ✅ |
| `lineup` | array | ❌ **Toujours `[]`** en freemium |
| `bench` | array | ❌ **Toujours `[]`** en freemium |
| `coach` | object | ❌ Non retourné dans `/matches`, dispo via `/teams/{id}` |

**Sous-structure `score`** :
| Champ | Type | Description |
|---|---|---|
| `winner` | enum / null | `HOME_TEAM \| AWAY_TEAM \| DRAW`, `null` avant fin |
| `duration` | enum | `REGULAR \| EXTRA_TIME \| PENALTY_SHOOTOUT` |
| `fullTime.home` / `.away` | int / null | Score à 90' (ou après prolongation selon `duration`) |
| `halfTime.home` / `.away` | int / null | Score à la mi-temps |
| `extraTime.home` / `.away` | int / null | Présent si `duration == EXTRA_TIME` (sinon objet à `null`) |
| `penalties.home` / `.away` | int / null | Présent si `duration == PENALTY_SHOOTOUT` |

---

## Enum `status`

| Valeur | Signification | Action côté data-service |
|---|---|---|
| `SCHEDULED` | Programmé, date confirmée mais pas encore l'heure exacte | Stocker en `SCHEDULED` |
| `TIMED` | Programmé avec heure confirmée | Stocker en `SCHEDULED` (même mapping interne) |
| `IN_PLAY` | En cours | Stocker en `LIVE` |
| `PAUSED` | Pause (mi-temps) | Stocker en `LIVE` (pas de mapping `SUSPENDED`, c'est juste une mi-temps) |
| `EXTRA_TIME` | Prolongations en cours | Stocker en `LIVE` |
| `PENALTY_SHOOTOUT` | Tirs au but en cours | Stocker en `LIVE` |
| `FINISHED` | Terminé | Stocker en `FINISHED` |
| `SUSPENDED` | Interrompu (incident, arrêt arbitre) | Stocker en `SUSPENDED` |
| `POSTPONED` | Reporté | Stocker en `POSTPONED` |
| `CANCELLED` | Annulé | Stocker en `CANCELLED` |
| `AWARDED` | Résultat sur tapis vert | Stocker en `FINISHED` |

---

## Enum `stage`

`FINAL`, `THIRD_PLACE`, `SEMI_FINALS`, `QUARTER_FINALS`, `LAST_16`, `LAST_32`, `LAST_64`, `LAST_128`, `ROUND_4`, `ROUND_3`, `ROUND_2`, `ROUND_1`, `GROUP_STAGE`, `PRELIMINARY_ROUND`, `QUALIFICATION`, `QUALIFICATION_ROUND_1`, `QUALIFICATION_ROUND_2`, `QUALIFICATION_ROUND_3`, `PLAYOFFS`, `PLAYOFF_ROUND_1`, `PLAYOFF_ROUND_2`, `REGULAR_SEASON`, `CLAUSURA`, `APERTURA`, `CHAMPIONSHIP`, `RELEGATION`, `RELEGATION_ROUND`.

---

## `/competitions/{code}/standings` — Classement

```jsonc
{
  "filters": { "season": "2026" },
  "competition": { "id": 2021, "name": "Premier League", "code": "PL", "emblem": "..." },
  "season": { "id": 2502, "startDate": "...", "endDate": "...", "currentMatchday": 1, "winner": null },
  "standings": [
    {
      "stage": "REGULAR_SEASON",
      "type": "TOTAL",                  // "TOTAL" | "HOME" | "AWAY"
      "group": null,
      "table": [
        {
          "position": 1,
          "team": { "id": 1044, "name": "AFC Bournemouth", "shortName": "Bournemouth", "tla": "BOU", "crest": "..." },
          "playedGames": 0,
          "form": null,                 // "WWLDW" quand des matchs ont été joués
          "won": 0, "draw": 0, "lost": 0,
          "points": 0,
          "goalsFor": 0, "goalsAgainst": 0, "goalDifference": 0
        }
      ]
    }
  ]
}
```

⚠️ **`standings` est un array** — en ligues classiques on a `TOTAL` uniquement, mais Champions League en phase de groupes peut renvoyer plusieurs entrées (une par groupe).

---

## `/competitions/{code}/scorers` — Top buteurs

```jsonc
{
  "count": 5,
  "competition": { "id": 2002, "name": "Bundesliga", "code": "BL1", ... },
  "season": { "id": ..., "currentMatchday": ..., ... },
  "scorers": [
    {
      "player": {
        "id": 8004, "name": "Harry Kane", "firstName": "Harry", "lastName": "Kane",
        "dateOfBirth": "1993-07-28", "nationality": "England",
        "section": "Offence",
        "position": null,        // null en freemium
        "shirtNumber": null      // null en freemium
      },
      "team": { "id": 5, "name": "FC Bayern München", "tla": "FCB", "crest": "...", "venue": "Allianz Arena", ... },
      "playedMatches": 32,
      "goals": 36,
      "assists": 4,
      "penalties": 10
    }
  ]
}
```

Paramètre optionnel : `?limit=N` (defaults to 10).

---

## ❌ Ce qui N'EST PAS disponible (freemium)

**À ne JAMAIS promettre / implémenter** pour ce provider tant qu'on est en Tier One :

| Feature | Champ retourné | Verdict |
|---|---|---|
| Buteurs par match | `match.goals[]` | **toujours `[]`** même en FINISHED |
| Cartons | `match.bookings[]` | **toujours `[]`** |
| Remplacements | `match.substitutions[]` | **toujours `[]`** |
| Compositions / lineups | `team.lineup`, `team.bench` | **toujours `[]`** |
| Roster joueurs | `/teams/{id}.squad` | **toujours `[]`** (le coach est dispo) |
| Stade | `match.venue` | quasi toujours `null` |
| Affluence | `match.attendance` | quasi toujours `null` |
| Stats détaillées (xG, possession, tirs, corners…) | — | n'existe pas |
| Cotes | — | n'existe pas |
| Probabilités | — | n'existe pas |
| H2H direct (confrontations) | — | n'existe pas (à calculer côté nous) |
| Timeline minute par minute | — | n'existe pas |

**Conséquence directe pour PronoApp** :
- Pas de "timeline live" → US-014, US-038 (KEY_POINT events) à archiver.
- Pas de badges "buteur du match" / "carton rouge" → fonctionnalité à supprimer.
- Pas de lineups dans l'UI match → écran "compositions" à supprimer.
- Pas de stats détaillées dans `events_json` / `stats_json` → nullifier ces colonnes pour les nouveaux matchs.

---

## "Live light" — ce qu'on peut afficher pendant un match

Avec freemium, on a uniquement par polling :

| Champ | Donnée |
|---|---|
| `status` | `IN_PLAY` / `PAUSED` / `EXTRA_TIME` / `PENALTY_SHOOTOUT` |
| `minute` | minute en cours |
| `injuryTime` | additionnelles |
| `score.fullTime.{home,away}` | score actuel (mis à jour serveur, label inchangé) |
| `score.halfTime.{home,away}` | score à la mi-temps (rempli dès `PAUSED`) |

Pattern d'affichage mobile recommandé :
- Carte match : `{homeName} {homeScore} – {awayScore} {awayName}  ⏱ 67'` quand `IN_PLAY`.
- Badge `MT 1-0` quand `PAUSED`.
- **Pas de tab "timeline"**, **pas de tab "stats"**, **pas de tab "compositions"**.

---

## Pièges critiques

1. **Saison "currentSeason"** : `currentSeason.id` est un entier interne (ex: `2502`). Quand tu veux passer `?season=` dans une query, c'est l'**année de début** (ex: `2026`), pas l'id.

2. **Rate limit strict 10/min** : si tu reçois un `429`, attendre `X-RequestCounter-Reset` secondes avant de retry. Backoff exponentiel obligatoire dans le client HTTP.

3. **`dateFrom` + `dateTo` obligatoires ensemble** : si tu envoies seulement `dateFrom`, l'API renvoie `400`.

4. **Plage `dateTo - dateFrom`** : non documentée, mais des tests jusqu'à 1 an ont fonctionné sur PL. Pour rester safe, chunker par 30-60 jours.

5. **`stage` peut changer en cours de saison** pour les tournois à phases (CL, EC, WC). Toujours relire au catch-up plutôt que figer à la création.

6. **`group` est `null` en ligue** (PL, BL1, FL1…) — c'est normal, ne pas chercher à le remplir.

7. **`match.id` est globalement unique** (cross-competition). Toujours scoper quand même par `sport_id` en DB pour cohérence avec le pattern existant, mais il n'y a pas de collision possible.

8. **`utcDate`** est toujours UTC, jamais d'offset local. Convertir côté affichage seulement.

9. **`/matches?ids=` plafond** : non documenté, batcher par 50 par sécurité (cf. piège connu du projet sur les endpoints bulk).

10. **`teams/{id}.squad` est vide** mais `coach` est rempli — ne pas conclure "team détaillée pas dispo".

---

## Mapping vers le modèle interne `RawFixture` du data-service

L'idée : préserver l'interface `RawFixture` actuelle dans `data-service/src/allsportsapi/*` en la **remplaçant** par un module `data-service/src/footballdata/*` qui produit le même type cible côté domaine, mais une nouvelle structure source `FdMatch`.

**Champs source → adapter `football.adapter.ts` (refonte)** :

| Champ adapter | Source football-data.org |
|---|---|
| `toCompetitionExternalId(match)` | `match.competition.id` (entier) ou `match.competition.code` (string PL/BL1…) — choisir une seule convention et s'y tenir |
| `toScheduledAt(match)` | `new Date(match.utcDate)` |
| `toParticipants(match)` | `{ homeName: match.homeTeam.name, homeLogo: match.homeTeam.crest, awayName: match.awayTeam.name, awayLogo: match.awayTeam.crest }` |
| `toFixtureStatus(match)` | mapping enum (cf. tableau status plus haut) |
| `toHomeScore(match)` | `match.score.fullTime.home` |
| `toAwayScore(match)` | `match.score.fullTime.away` |
| `toMatchday(match)` | `match.matchday` |
| `toRound(match)` | dériver de `stage` + `group` (ex: `"GROUP_STAGE_A"`, `"LAST_16"`) |
| `toLiveHash(match)` | `{ homeScore, awayScore, minute, period: match.status }` — pas plus, on n'a pas de timeline |
| `toEventsJson(match)` | `null` (pas dispo) |
| `toStatsJson(match)` | `null` (pas dispo) |
| `toScores(match)` | `[]` (foot n'utilise pas `DsFixtureScore` par période) |

---

## Pattern d'intégration dans le data-service

### Client HTTP minimal

```typescript
@Injectable()
export class FootballDataClient {
  private readonly baseUrl = 'https://api.football-data.org/v4';
  private readonly token = process.env.FOOTBALL_DATA_API_KEY!;

  private async get<T>(path: string, params?: Record<string, string>): Promise<T> {
    const url = new URL(this.baseUrl + path);
    Object.entries(params ?? {}).forEach(([k, v]) => url.searchParams.set(k, v));
    const res = await firstValueFrom(
      this.http.get<T>(url.toString(), { headers: { 'X-Auth-Token': this.token } }),
    );
    return res.data;
  }

  getMatches(code: string, dateFrom: string, dateTo: string) {
    return this.get<MatchesResponse>(`/competitions/${code}/matches`, { dateFrom, dateTo });
  }
  getStandings(code: string)  { return this.get<StandingsResponse>(`/competitions/${code}/standings`); }
  getScorers(code: string, limit = 10) {
    return this.get<ScorersResponse>(`/competitions/${code}/scorers`, { limit: String(limit) });
  }
}
```

### Catch-up et sync quotidien

- **`/competitions/{code}/matches?dateFrom=&dateTo=`** remplace l'endpoint global AllSports. Une boucle sur les 12 codes par cycle (= 12 appels / cycle, soit 1.2 min au rate limit minimum).
- Pas de limite documentée sur la largeur de fenêtre — on peut faire 30 jours en un coup. Conserver la logique de chunking actuelle par sécurité (chunks 30 jours).
- L'ancien `getLivescore(sport)` n'existe pas en équivalent. À la place : `getMatches(code, today, today)` avec filtrage `status=IN_PLAY` côté client, exécuté par le `livescore.consumer.ts` toutes les 30s (mais seulement si présence ACTIVE).

### Live light

- Polling toutes les 30s pour les compétitions ayant au moins un match `IN_PLAY` aujourd'hui.
- État stocké dans la state machine : transitions `SCHEDULED → LIVE → FINISHED` comme aujourd'hui, mais sans `events_json` ni timeline.

---

## Évolution future (hors V1)

Si on passe sur un plan payant, ouvrir les features :
- Tier Two (50 req/min) : 25+ compétitions
- Tier Three (75 req/min) : compétitions encore plus larges + lineups partielles
- Tier Four (95 req/min) : tout, y compris stats. Mais lineups, goals, bookings restent limités même en payant — **vérifier sur la page coverage avant d'élargir le périmètre**.

À ce moment-là : **archiver ce fichier** en `football-expert-freemium-archive.md` et créer un `football-expert.md` neuf basé sur des appels réels au nouveau plan.
