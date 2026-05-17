# Spécifications Techniques — Data Service (Live API)

> **Version :** v2 — Mai 2026 (branche `feat/live-api-v2-allsports`)  
> **Service :** `data-service/` — Port 3001  
> **Prefix global :** `/api/v1`  
> **Source de données :** AllSports API v2

---

## Table des matières

1. [Architecture](#1-architecture)
2. [Endpoints REST](#2-endpoints-rest)
3. [WebSocket Gateway](#3-websocket-gateway)
4. [SSE Gateway](#4-sse-gateway)
5. [Workers BullMQ](#5-workers-bullmq)
6. [Machine à états (Fixture)](#6-machine-à-états-fixture)
7. [Intégration AllSports API](#7-intégration-allsports-api)
8. [Patterns Redis](#8-patterns-redis)
9. [Schéma de base de données (ds)](#9-schéma-de-base-de-données-ds)
10. [Compétitions configurées](#10-compétitions-configurées)
11. [Flux de données complet](#11-flux-de-données-complet)

---

## 1. Architecture

### Stack technique

| Composant | Technologie |
|-----------|-------------|
| Framework | NestJS (Node.js) |
| ORM | Prisma 6.x |
| Base de données | PostgreSQL — schéma `ds` |
| Queue | BullMQ + Redis |
| Pub/Sub | Redis (ioredis) |
| WebSocket | Socket.io (NestJS Gateway) |
| SSE | Observable RxJS (NestJS) |
| Source données | AllSports API v2 |

### Structure des modules

```
data-service/src/
├── allsportsapi/           # Client HTTP AllSports API
├── modules/
│   └── fixture/            # Service fixtures REST
├── worker/
│   ├── consumers/          # Processeurs BullMQ
│   │   ├── sync-daily.consumer.ts
│   │   ├── livescore.consumer.ts
│   │   ├── stale-resolver.consumer.ts
│   │   └── fixture-enrichment.consumer.ts
│   ├── repositories/       # Accès DB (Prisma)
│   ├── adapters/           # Normalisation AllSports → DB
│   ├── fixture-upsert.service.ts
│   ├── fixture.state-machine.ts
│   ├── live.gateway.ts     # WebSocket
│   ├── sse.gateway.ts      # SSE
│   ├── scheduler.service.ts
│   └── catch-up.service.ts
├── scripts/                # seed.ts, update-seed.ts, purge-season.ts
└── shared/season/          # Utilitaires saison
```

### Séparation des responsabilités

| Composant | Responsabilité |
|-----------|---------------|
| `sync-daily` | Synchronise les fixtures à venir depuis AllSports |
| `livescore` | Pollue le score des matchs en cours toutes les 30s |
| `stale-resolver` | Détecte et ferme les fixtures zombies |
| `fixture-enrichment` | Enrichit les fixtures terminés (scores détaillés, events) |
| `catch-up` | Récupère les données manquées (après un downtime) |
| `live.gateway` | Diffuse les scores live via WebSocket aux clients |
| `sse.gateway` | Alternative SSE pour le flux live |

---

## 2. Endpoints REST

**Rate limiting global :** 60 requêtes / 60 secondes / IP (ThrottlerGuard)

### 2.1 Fixtures

#### `GET /fixtures/today`

Retourne les fixtures du jour (SCHEDULED + LIVE + FINISHED).

**Query params :**
```
sport?  : FOOTBALL | BASKETBALL | TENNIS
status? : SCHEDULED | LIVE | FINISHED | SUSPENDED | CANCELLED | POSTPONED
```

**Comportement :**
- Données LIVE enrichies depuis le hash Redis (`fixture:{id}:live`)
- Cache 30s (sauf status=LIVE, non caché)

---

#### `GET /fixtures/upcoming`

Prochains fixtures (7 prochains jours par défaut), paginés par curseur.

**Query params :**
```
sport?  : SportType
from?   : ISO date
to?     : ISO date
cursor? : string (opaque cursor pour pagination)
limit?  : number (défaut 20)
```

**Réponse :**
```json
{
  "items": [...],
  "nextCursor": "string | null"
}
```

Cache 60s.

---

#### `GET /fixtures/:id`

Détail d'un fixture (incluant competition, sport, scores, events).

**Cache :**
| Statut | Cache |
|--------|-------|
| LIVE | 15s |
| SCHEDULED | 60s |
| FINISHED | 600s |

---

#### `GET /competitions/:id/fixtures`

Fixtures d'une compétition, paginés par curseur.

**Query params :** `cursor?`, `limit?` (défaut 20)

---

#### `GET /fixtures/:id/live`

Données live depuis Redis directement.

**Rate limit spécifique :** 10 requêtes / 60s / IP / fixture

**Réponse :**
```json
{
  "status": "LIVE",
  "homeScore": "2",
  "awayScore": "1",
  "minute": "67",
  "period": "2nd half",
  "updatedAt": "2026-05-16T14:35:42.123Z"
}
```

Retourne 404 si aucune donnée live en Redis (match non en cours).

---

### 2.2 Compétitions

#### `GET /competitions`

Liste toutes les compétitions actives.

**Query params :**
```
sport?   : SportType
country? : string (insensible à la casse)
```

Cache 300s.

---

#### `GET /competitions/:id`

Détail d'une compétition. Cache 600s.

---

#### `GET /competitions/:id/standings`

**Non implémenté.** Retourne `{ competitionId, standings: [] }`.

---

### 2.3 Admin

> Endpoints non sécurisés (usage interne / dev).

| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/admin/status` | `{ liveCount: number }` |
| POST | `/admin/sync` | Déclenche sync (query: `sport?`) |
| POST | `/admin/livescore` | Déclenche poll livescore (query: `sport?`) |
| POST | `/admin/backfill` | Backfill toutes les compétitions trackées |

---

### 2.4 Format de réponse Fixture (FixtureSerializer)

```typescript
{
  id: string;
  sport: string;           // 'FOOTBALL' | 'BASKETBALL' | 'TENNIS'
  externalId: string;
  competition: {
    id: string;
    name: string;
    country: string;
    logo: string;
  };
  home: { name: string; logo: string; score: number | null };
  away: { name: string; logo: string; score: number | null };
  scheduledAt: string;     // ISO8601
  status: FixtureStatus;
  minute?: string;
  period?: string;
  matchday?: number;
  round?: string;
  // Enrichi si FINISHED :
  periods?: Array<{ period: string; home_score: number; away_score: number }>;  // Football/Basketball
  sets?: Array<{ period: string; home_score: number; away_score: number }>;     // Tennis
  events?: Array<{
    type: string;
    minute: number;
    player: string;
    team_side: 'home' | 'away';
    detail: string;
  }>;
  // Overlay live depuis Redis :
  updatedAt?: string;
}
```

---

## 3. WebSocket Gateway

**Namespace :** `/live`  
**Transport :** WebSocket uniquement (Socket.io)  
**CORS :** Toutes origines

### Limites de connexion

| Paramètre | Valeur |
|-----------|--------|
| Fixtures max par connexion | 5 |
| Connexions max par IP | 3 |
| Timeout d'inactivité | 60 secondes |

### Événements Client → Serveur

| Événement | Payload | Action |
|-----------|---------|--------|
| `subscribe` | `{ fixtureId: string }` | S'abonne au fixture, reçoit snapshot |
| `unsubscribe` | `{ fixtureId: string }` | Se désabonne |
| `ping` | — | Répond avec `pong`, reset timeout inactivité |

### Événements Serveur → Client

| Événement | Payload | Déclencheur |
|-----------|---------|-------------|
| `snapshot` | `{ fixtureId, data: hash }` | Immédiatement après subscribe |
| `update` | `{ fixtureId, homeScore, awayScore, minute, period, status, updatedAt }` | À chaque changement de score |
| `error` | `{ message: string }` | Limite de connexion / fixtures atteinte |
| `pong` | `{ ts: number }` | En réponse à `ping` |

### Événements spéciaux via update

| `event` dans le payload | Signification |
|------------------------|---------------|
| `MATCH_STARTED` | Le match vient de passer LIVE |
| `SCORE_UPDATE` | Mise à jour du score en cours |
| `MATCH_SUSPENDED` | Match suspendu |
| `MATCH_FINISHED` | Match terminé (le client doit se désabonner) |

### Modèle pub/sub

- Canal Redis : `fixture:{fixtureId}:events`
- Hash Redis (état courant) : `fixture:{fixtureId}:live`
- Plusieurs clients peuvent s'abonner au même fixture
- Cleanup automatique à la déconnexion

---

## 4. SSE Gateway

**Route :** `GET /fixtures/:id/live/stream`  
**Transport :** Server-Sent Events (HTTP long-polling)

### Événements SSE

| Type | Payload | Fréquence |
|------|---------|-----------|
| `SNAPSHOT` | Hash Redis initial | À la connexion |
| `UPDATE` | Données depuis Redis pub/sub | Sur changement |
| `heartbeat` | `{ event: 'heartbeat' }` | Toutes les 30s |
| `MATCH_FINISHED` | — | À la fin du match (ferme le stream) |

---

## 5. Workers BullMQ

### 5.1 Queue `sync-daily` — SyncDailyConsumer

**Objectif :** Synchroniser les fixtures depuis AllSports vers la DB.

**Planification :**
| Déclencheur | Mode | Fenêtre |
|-------------|------|---------|
| Démarrage de l'app | catch-up | Depuis dernier sync |
| Cron `0 3 * * *` (03:00) | full | Aujourd'hui + 45 jours |
| Cron toutes les 10min | today | Aujourd'hui uniquement |
| Trigger manuel `/admin/sync` | configurable | — |

**Logique :**
```
Pour chaque sport :
  Si mode=today et aucun match aujourd'hui → skip
  Fetch AllSports (getFixtures)
  Pour chaque fixture brut :
    Normaliser via adapter (sport-specific)
    Vérifier compétition trackée + saison valide
    Si nouveau → createFixture
    Si status changé → state machine transition()
    Si LIVE → skip (livescore en est propriétaire)
  Si des LIVE détectés → trigger queue livescore
```

**Retry :** 4 tentatives, backoff exponentiel 1s

---

### 5.2 Queue `livescore` — LivescoreConsumer

**Objectif :** Maintenir les scores live en temps réel.

**Planification :** Cron toutes les 30 secondes

**Logique :**
```
Si worker:live-count == 0 → skip (aucun match live)
Pour chaque sport :
  Fetch AllSports getLivescore()
  Pour chaque fixture dans la réponse :
    Si fixture tracked en DB :
      Si status changé → state machine transition()
      Si LIVE → updateLiveHash() → Redis + pub/sub
  Vérifier les LIVE en DB absents de l'API :
    Si absent depuis ≥ 2 cycles → fetch individuel par matchId
    (missed-cycle fallback)
```

**Missed-cycle map :** `Map<fixtureId, missedCycles>` — réinitialisé quand trouvé dans l'API.

---

### 5.3 Queue `stale-resolver` — StaleResolverConsumer

**Objectif :** Détecter et fermer les fixtures zombies (non terminés par l'API).

**Planification :** Cron toutes les 10 minutes

**Seuils de péremption :**
| Sport | Seuil stale | Seuil zombie |
|-------|-------------|--------------|
| Football | 3h | 24h |
| Basketball | 3h | 24h |
| Tennis | 5h | 24h |

**Logique (watermark pattern) :**
```
Lire DsSport.stale_watermark (dernière fenêtre scannée)
Si watermark null → scan depuis l'epoch (premier run)
Sinon → scan de [watermark, now - seuil_stale)

Chercher fixtures SCHEDULED | LIVE dans la fenêtre
Si trouvés :
  Batch fetch par date depuis AllSports
  Upsert chaque fixture (skipLive=false → prend ownership)
  Si encore LIVE → trigger livescore
Sinon si API vide pour date > 24h :
  Zombie-close : forcer SCHEDULED → FINISHED pour tous

Avancer watermark = cutoff (seulement si succès)
```

---

### 5.4 Queue `fixture-enrichment` — FixtureEnrichmentConsumer

**Objectif :** Enrichir les fixtures terminés avec scores détaillés et événements.

**Déclenchement :** Automatique quand la machine à états passe un fixture à FINISHED.

**Logique :**
```
Fetch détail fixture depuis AllSports (getFixtureById)
Normaliser via adapter :
  toScores()  → DsFixtureScore rows (par période)
  toEvents()  → DsFixtureEvent rows (buts, cartons, etc.)
Upsert scores (clé unique: fixture_id + period)
Remplacer events (delete + create, idempotent)
Marquer fixture.enriched_at = now
Invalider cache REST : del api:fixture:{id}
```

---

### 5.5 CatchUpService (démarrage)

```
Au démarrage du worker, avant le premier job de sync :
Déterminer la fenêtre :
  Si dernier UPDATE_SEED existe → depuis ce timestamp
  Sinon si FIRST_SEED existe → depuis ce timestamp
  Sinon → 30 derniers jours
Fetch AllSports pour la fenêtre complète
Upsert direct (bypass state machine, idempotent)
Logger "+X créés, ~Y mis à jour"
```

---

## 6. Machine à états (Fixture)

### Transitions autorisées

```
SCHEDULED ──→ LIVE
SCHEDULED ──→ FINISHED
SCHEDULED ──→ POSTPONED
SCHEDULED ──→ CANCELLED
LIVE      ──→ FINISHED
LIVE      ──→ SUSPENDED
LIVE      ──→ CANCELLED
SUSPENDED ──→ LIVE
```

Toute autre transition est rejetée avec une erreur loguée.

### Actions par transition

#### SCHEDULED → LIVE
```
DB : status=LIVE, home_score, away_score, minute, period
Redis : HSET fixture:{id}:live {status, homeScore, awayScore, minute, period, updatedAt}
Redis : HSET live:score:allsports-{sport}-{externalId} (bridge key)
Redis : INCR worker:live-count
Redis : PUBLISH fixture:{id}:events {event: 'MATCH_STARTED', fixtureId}
```

#### LIVE → FINISHED
```
DB : status=FINISHED
Redis : HSET fixture:{id}:live (score final si fourni)
Redis : DEL fixture:{id}:live
Redis : DEL live:score:allsports-{sport}-{externalId}
Redis : DECR worker:live-count
Redis : PUBLISH fixture:{id}:events {event: 'MATCH_FINISHED', fixtureId}
BullMQ : Enqueue fixture-enrichment job
```

#### LIVE → SUSPENDED
```
DB : status=SUSPENDED
Redis : HSET fixture:{id}:live {status: SUSPENDED}
Redis : PUBLISH fixture:{id}:events {event: 'MATCH_SUSPENDED', fixtureId}
```

#### SUSPENDED → LIVE
```
(identique à SCHEDULED → LIVE)
```

#### updateLiveHash() (sans changement de statut)
```
Redis : HSET fixture:{id}:live {homeScore, awayScore, minute, period, updatedAt}
Redis : HSET live:score:allsports-{sport}-{externalId} (bridge)
Redis : PUBLISH fixture:{id}:events {event: 'SCORE_UPDATE', fixtureId, data: hash}
```

### Format du live hash Redis

```json
{
  "status": "LIVE",
  "homeScore": "2",
  "awayScore": "1",
  "minute": "67",
  "period": "2nd half",
  "updatedAt": "2026-05-16T14:35:42.123Z"
}
```

---

## 7. Intégration AllSports API

**Base URL :** `https://apiv2.allsportsapi.com`  
**Auth :** API key par sport (football vs basketball/tennis)  
**Format réponse :** `{ success: 1, result: RawFixture[] }`

### Endpoints utilisés

| Méthode | Params clés | Usage |
|---------|-------------|-------|
| `GET /{sport}/?met=Fixtures&from=&to=` | from, to (YYYY-MM-DD) | sync-daily, catch-up |
| `GET /{sport}/?met=Livescore` | — | livescore consumer |
| `GET /{sport}/?met=Fixtures&leagueId=` | leagueId, from, to | backfill par compétition |
| `GET /{sport}/?met=Fixtures&matchId=` | matchId (event_key) | missed-cycle, enrichment |

**Sport URL path :**
- Football → `/football/`
- Basketball → `/basketball/`
- Tennis → `/tennis/`

### Interface RawFixture (réponse AllSports)

```typescript
{
  event_key: string;                    // ID unique AllSports
  event_date: string;                   // "YYYY-MM-DD"
  event_time: string;                   // "HH:MM"
  event_home_team: string;
  event_away_team: string;
  event_home_team_logo?: string;
  event_away_team_logo?: string;
  event_final_result: string;           // "2 - 1" (score FT)
  event_live_result?: string;           // "1 - 0" (score live)
  event_status: string;                 // voir mapping ci-dessous
  event_live: "0" | "1";
  league_name: string;
  league_key: string;                   // competition.external_id
  league_season: string;                // "2025/2026"
  league_country?: string;
  league_logo?: string;
  event_round?: string;                 // "Matchday 5" ou "Round 5"

  // Football seulement
  event_halftime_result?: string;
  goalscorers?: Array<{ time, home_scorer, away_scorer, info }>;
  cards?: Array<{ time, home_fault, away_fault, card }>;

  // Basketball seulement
  scores?: {
    "1stQuarter": [string, string];
    "2ndQuarter": [string, string];
    "3rdQuarter": [string, string];
    "4thQuarter": [string, string];
    "overTime"?: [string, string];
  };

  // Tennis seulement
  event_sets?: Array<{ score_first_player, score_second_player }>;
}
```

### Mapping statut AllSports → FixtureStatus

**Football :**
| event_status AllSports | FixtureStatus |
|------------------------|---------------|
| "1" / "1st half" / "45+2" / "2nd half" / "90+1" / "Extra Time" | LIVE |
| "Finished" / "FT" / "AET" / "Pen" / "After Penalty" | FINISHED |
| "Postponed" / "Posponed" | POSTPONED |
| "Cancelled" / "Canceled" | CANCELLED |
| "Suspended" / "Interrupted" | SUSPENDED |
| Défaut / "Not Started" | SCHEDULED |

**Basketball :**
| event_status AllSports | FixtureStatus |
|------------------------|---------------|
| "Q1" / "Q2" / "Q3" / "Q4" / "HT" / "OT" | LIVE |
| "After Over Time" / "After Extra Time" / "Finished" / "FT" / "AOT" / "AET" | FINISHED |
| "Not Started" | SCHEDULED |

**Tennis :** Mapping simplifié (pas de gestion de quarters).

### Pattern Adapter (ISportAdapter)

Chaque sport implémente `ISportAdapter` :

```typescript
interface ISportAdapter {
  toFixtureStatus(raw: RawFixture): FixtureStatus;
  toScheduledAt(raw: RawFixture): Date;
  toParticipants(raw: RawFixture): { homeName, awayName, homeLogo, awayLogo };
  toScores(raw: RawFixture): Array<{ period, homeScore, awayScore }>;
  toEvents(raw: RawFixture): Array<{ type, minute, player, teamSide, detail }>;
  toLiveHash(raw: RawFixture): Record<string, string>;
  toCompetitionExternalId(raw: RawFixture): string;
  toCompetitionName(raw: RawFixture): string;
  toCompetitionCountry(raw: RawFixture): string;
}
```

---

## 8. Patterns Redis

### Clés utilisées

| Clé | Type | Contenu | TTL |
|-----|------|---------|-----|
| `fixture:{id}:live` | Hash | Score, minute, période, status, updatedAt | Supprimée à FINISHED |
| `live:score:allsports-{sport}-{externalId}` | Hash | Identique (bridge par ID externe) | Supprimée à FINISHED |
| `fixture:{id}:events` | Channel pub/sub | Events JSON (MATCH_STARTED, SCORE_UPDATE, MATCH_FINISHED) | — |
| `worker:live-count` | Counter | Nombre de fixtures LIVE (atomic INCR/DECR) | — |
| `api:fixture:{id}` | Cache REST | Réponse sérialisée | 15–600s selon statut |
| `api:fixtures:today:{sport}:{status}` | Cache REST | Fixtures du jour | 30s |

### Pub/sub protocol

Chaque message publié sur `fixture:{id}:events` est un JSON :
```json
{
  "event": "SCORE_UPDATE",
  "fixtureId": "uuid",
  "data": { "homeScore": "2", "awayScore": "1", "minute": "67", "period": "2nd half", "updatedAt": "..." }
}
```

---

## 9. Schéma de base de données (ds)

Le schéma PostgreSQL `ds` est la propriété exclusive du data-service. L'API ne fait que le lire.

### DsSport

```sql
ds_sports
  id              UUID PK
  slug            ENUM('FOOTBALL', 'BASKETBALL', 'TENNIS') UNIQUE
  stale_watermark TIMESTAMPTZ   -- Dernière date scannée par le stale-resolver
```

### DsCompetition

```sql
ds_competitions
  id              UUID PK
  sport_id        UUID FK → ds_sports.id
  external_id     VARCHAR(50)    -- league_key AllSports
  name            VARCHAR(150) NOT NULL
  country         VARCHAR(100)
  logo_url        VARCHAR(500)
  is_active       BOOLEAN DEFAULT true
  is_live_tracked BOOLEAN DEFAULT false   -- Inclus dans le poll livescore
  season_end      TIMESTAMPTZ             -- Date de fin de saison
  UNIQUE(sport_id, external_id)
  INDEX(sport_id, is_active)
```

### DsFixture

```sql
ds_fixtures
  id             UUID PK
  sport_id       UUID FK → ds_sports.id
  competition_id UUID FK → ds_competitions.id
  external_id    VARCHAR(50)                -- event_key AllSports
  home_name      VARCHAR(150) NOT NULL
  away_name      VARCHAR(150) NOT NULL
  home_logo      VARCHAR(500)
  away_logo      VARCHAR(500)
  scheduled_at   TIMESTAMPTZ NOT NULL
  status         ENUM('SCHEDULED','LIVE','SUSPENDED','FINISHED','CANCELLED','POSTPONED')
  home_score     INTEGER
  away_score     INTEGER
  minute         INTEGER
  period         VARCHAR(30)
  matchday       INTEGER
  round          VARCHAR(100)               -- "Round 5", "QF", etc.
  enriched_at    TIMESTAMPTZ                -- Quand events/scores détaillés ont été chargés
  created_at     TIMESTAMPTZ
  updated_at     TIMESTAMPTZ (auto-update)
  UNIQUE(sport_id, external_id)
  INDEX(scheduled_at, status)
  INDEX(status)
  INDEX(competition_id, scheduled_at)
```

### DsFixtureScore

```sql
ds_fixture_scores
  id         UUID PK
  fixture_id UUID FK → ds_fixtures.id CASCADE DELETE
  period     VARCHAR(30)   -- "HT", "FT", "Q1", "Set 1", etc.
  home_score INTEGER NOT NULL
  away_score INTEGER NOT NULL
  UNIQUE(fixture_id, period)
```

### DsFixtureEvent

```sql
ds_fixture_events
  id          UUID PK
  fixture_id  UUID FK → ds_fixtures.id CASCADE DELETE
  type        ENUM('GOAL','YELLOW_CARD','RED_CARD','SUBSTITUTION','PENALTY_GOAL','OWN_GOAL','QUARTER_END','SET_WON')
  minute      INTEGER
  player      VARCHAR(150)
  team_side   VARCHAR(10)   -- 'home' | 'away'
  detail      VARCHAR(150)
  occurred_at TIMESTAMPTZ
  created_at  TIMESTAMPTZ
  INDEX(fixture_id, type)
```

### DsFixtureStat

```sql
ds_fixture_stats
  id         UUID PK
  fixture_id UUID FK → ds_fixtures.id CASCADE DELETE
  key        VARCHAR(100)   -- "possession", "shots_on_target", etc.
  home_value VARCHAR(50)    -- "52%"
  away_value VARCHAR(50)    -- "48%"
  UNIQUE(fixture_id, key)
```

### DsSyncLog

```sql
ds_sync_logs
  id             UUID PK
  type           ENUM('FIRST_SEED', 'UPDATE_SEED')
  sport          VARCHAR(20)    -- FOOTBALL | BASKETBALL | TENNIS
  competition_id UUID FK → ds_competitions.id  -- optionnel
  from_date      TIMESTAMPTZ
  to_date        TIMESTAMPTZ
  executed_at    TIMESTAMPTZ DEFAULT now()
  competitions   INTEGER DEFAULT 0   -- Nombre de compétitions sync
  fixtures       INTEGER DEFAULT 0   -- Nombre de fixtures créés/mis à jour
  details        JSONB               -- Métadonnées custom
  INDEX(sport, type, executed_at DESC)
```

---

## 10. Compétitions configurées

Source : `competitions.json` à la racine du projet.

### Résumé

| Sport | Compétitions | Trackées live |
|-------|-------------|---------------|
| Football | 19 | Toutes |
| Basketball | 2 | NBA + EuroLeague |
| Tennis | 14 | Tous les tournois |

### Football — IDs AllSports

| Compétition | ID | is_live_tracked |
|-------------|-----|-----------------|
| Champions League | 3 | true |
| Europa League | 4 | true |
| Conference League | 683 | true |
| Premier League | 152 | true |
| La Liga | 302 | true |
| Bundesliga | 175 | true |
| Serie A | 207 | true |
| Ligue 1 | 168 | true |
| ... | ... | true |

### Tennis — IDs AllSports

| Tournoi | ID | Season end |
|---------|-----|-----------|
| Australian Open | 1236 | 2026-02-02 |
| Roland Garros | 2155 | 2026-06-08 |
| Wimbledon | 2053 | 2026-07-20 |
| US Open | 1217 | 2026-09-15 |
| Indian Wells | 1903 | 2026-03-20 |
| ... | ... | ... |

### Structure competitions.json

```json
{
  "FOOTBALL": {
    "eurocups": [
      { "name": "Champions League", "allsports_id": "3", "country": "eurocups", "is_live_tracked": true, "season_end": "2026-06-30" }
    ],
    "england": [ ... ],
    ...
  },
  "BASKETBALL": { ... },
  "TENNIS": { ... }
}
```

---

## 11. Flux de données complet

### Flux normal (match live)

```
03:00 daily sync
  └→ AllSports API : Fixtures today + 45j
  └→ DB upsert : DsFixture (status=SCHEDULED)

Jour J, H-30min
  └→ sync-daily today (cron 10min) : rien de nouveau

Coup d'envoi
  └→ livescore poll (cron 30s)
      └→ AllSports : LIVE data
      └→ State machine : SCHEDULED → LIVE
          └→ DB : status=LIVE, home_score, away_score, minute
          └→ Redis : HSET fixture:{id}:live
          └→ Redis : INCR worker:live-count
          └→ Redis PUBLISH : MATCH_STARTED

Pendant le match (toutes les 30s)
  └→ livescore poll
      └→ State machine : updateLiveHash()
          └→ Redis : HSET fixture:{id}:live (score mis à jour)
          └→ Redis PUBLISH : SCORE_UPDATE

Les clients WebSocket abonnés reçoivent 'update' en temps réel

Fin du match
  └→ livescore poll
      └→ State machine : LIVE → FINISHED
          └→ DB : status=FINISHED
          └→ Redis : DEL fixture:{id}:live
          └→ Redis : DECR worker:live-count
          └→ Redis PUBLISH : MATCH_FINISHED
          └→ BullMQ : fixture-enrichment job enqueued

Quelques minutes après
  └→ fixture-enrichment consumer
      └→ AllSports : getFixtureById (scores détaillés, events)
      └→ DB : upsert DsFixtureScore, DsFixtureEvent
      └→ DB : fixture.enriched_at = now()
      └→ Redis : DEL api:fixture:{id} (invalide le cache)
```

### Flux client WebSocket

```
Client → connect /live
Client → subscribe { fixtureId }
Server → Redis HGETALL fixture:{id}:live
Server → snapshot { fixtureId, data }
Server → Redis SUBSCRIBE fixture:{id}:events
  ...
Server → update { fixtureId, homeScore, awayScore, minute, ... }
  ...
Server → update { event: 'MATCH_FINISHED', fixtureId }
Client → auto-unsubscribe
```
