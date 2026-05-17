# Spécifications Techniques — API (NestJS)

> **Version :** v1 — Mai 2026  
> **Service :** `api/` — Port 3000  
> **Prefix global :** `/api`  
> **Swagger :** `/api-docs`

---

## Table des matières

1. [Architecture](#1-architecture)
2. [Authentification](#2-authentification)
3. [Module Users](#3-module-users)
4. [Module Events (Fixtures)](#4-module-events-fixtures)
5. [Module Predictions](#5-module-predictions)
6. [Module Leagues](#6-module-leagues)
7. [Module Gamification](#7-module-gamification)
8. [Module Insights](#8-module-insights)
9. [Module Scoring](#9-module-scoring)
10. [Module Live (WebSocket)](#10-module-live-websocket)
11. [Schéma de base de données](#11-schéma-de-base-de-données)
12. [Gestion des erreurs](#12-gestion-des-erreurs)
13. [Cross-cutting concerns](#13-cross-cutting-concerns)

---

## 1. Architecture

### Stack technique

| Composant | Technologie |
|-----------|-------------|
| Framework | NestJS (Node.js) |
| ORM | Prisma 6.x |
| Base de données | PostgreSQL (Neon, eu-west-2) |
| Auth | JWT + Passport |
| WebSocket | Socket.io (NestJS Gateway) |
| Validation | class-validator + class-transformer |
| Documentation | Swagger/OpenAPI |

### Structure des modules

```
api/src/modules/
├── auth/           # Authentification & tokens
├── users/          # Profils utilisateurs
├── events/         # Fixtures (lecture depuis schéma ds/)
├── predictions/    # Pronostics
├── leagues/        # Ligues & membres
├── gamification/   # Classements & badges
├── insights/       # Infos contextuelles matchs
├── scoring/        # Calcul des points
├── live/           # Gateway WebSocket
└── providers/      # OAuth provider storage (interne)
```

### Pattern architectural

Chaque module suit une architecture en couches :
- **Presentation** : Controller (routes, DTOs)
- **Application** : Service + Use Cases (logique métier)
- **Domain** : Entités + Contrats (interfaces repository)
- **Infrastructure** : Repository Prisma (accès base de données)

**Règle stricte :** Prisma n'est jamais appelé directement dans les services — uniquement dans les repositories.

### Accès multi-schéma PostgreSQL

L'API opère sur deux schémas PostgreSQL :
- `public` : données applicatives (users, predictions, leagues, scoring, gamification)
- `ds` : données sportives en lecture seule (fixtures, competitions, sports — propriété du data-service)

---

## 2. Authentification

### Endpoints

| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| POST | `/auth/register` | Public | Inscription |
| POST | `/auth/login` | Public | Connexion email/password |
| POST | `/auth/refresh` | Public | Renouvellement du token |
| POST | `/auth/logout` | JWT | Déconnexion appareil actuel |
| POST | `/auth/logout-all` | JWT | Déconnexion tous appareils |
| POST | `/auth/google` | Public | OAuth Google (mobile SDK) |
| POST | `/auth/microsoft` | Public | OAuth Microsoft (MSAL) |
| GET | `/auth/me` | JWT | Utilisateur courant |

### DTOs

**RegisterDto**
```typescript
{
  email: string;        // format email, requis
  username: string;     // 3–50 chars, alphanumérique + _, requis
  password: string;     // min 8 chars, 1 maj, 1 min, 1 chiffre, requis
  firstName: string;    // 2–100 chars, requis
  lastName: string;     // 2–100 chars, requis
  dateOfBirth: string;  // ISO date YYYY-MM-DD, requis
}
```

**LoginDto**
```typescript
{
  email: string;
  password: string;
}
```

**RefreshTokenDto**
```typescript
{
  refreshToken: string; // JWT format
}
```

**GoogleTokenDto / MicrosoftTokenDto**
```typescript
{
  idToken: string; // JWT du SDK mobile
}
```

**AuthResponse**
```typescript
{
  user: User;
  accessToken: string;
  refreshToken: string;
  expiresIn: number; // secondes
}
```

### Logique métier

#### Inscription (RegisterUserUseCase)
1. Vérification unicité email → `ConflictException` si existe
2. Vérification unicité username → `ConflictException` si existe
3. Hash password bcrypt (salt=10)
4. Création User + provider "email" en base
5. Génération paire de tokens (access 15min, refresh 7j)
6. Persistance du refresh token

#### Connexion (LoginUserUseCase)
1. Recherche user par email
2. Vérification que l'utilisateur a un password (pas OAuth-only)
3. `bcrypt.compare(password, hash)` → `UnauthorizedException` si invalide
4. Génération de nouveaux tokens

#### Refresh token (rotation)
1. Vérification signature JWT du refresh token
2. Suppression de l'ancien refresh token en base
3. Génération d'une nouvelle paire de tokens

#### OAuth Google / Microsoft
1. Vérification / décodage du `idToken`
2. Recherche user par email extrait du token
3. Si nouveau : création du compte (sans password)
4. Génération de tokens JWT internes

### Tokens

| Token | Durée | Stockage |
|-------|-------|---------|
| Access Token | 15 minutes | Mémoire client (non persisté) |
| Refresh Token | 7 jours | Table `refresh_tokens` + client |

**Payload JWT :**
```json
{ "sub": "uuid", "email": "...", "username": "..." }
```

---

## 3. Module Users

### Endpoints

| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| GET | `/users/:id` | JWT | Profil par ID |
| GET | `/users/email/:email` | JWT | Profil par email |
| GET | `/users/username/:username` | JWT | Profil par username |
| GET | `/users/check/email` | Public | Vérifie si email existe |
| GET | `/users/check/username` | JWT | Vérifie si username existe |
| PATCH | `/users/:id` | JWT | Mise à jour profil |
| DELETE | `/users/:id` | JWT | Suppression compte |

**UpdateUserDto**
```typescript
{
  firstName?: string;   // 2–100 chars
  lastName?: string;    // 2–100 chars
  dateOfBirth?: string; // ISO date
}
```

### Règles métier
- Un utilisateur peut uniquement modifier / supprimer son propre profil
- La suppression cascade sur : `refresh_tokens`, `user_providers`

---

## 4. Module Events (Fixtures)

### Endpoints

| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| GET | `/events/competitions` | Public | Compétitions trackées |
| GET | `/events` | Public | Liste des fixtures |
| GET | `/events/upcoming` | Public | Prochains matchs |
| GET | `/events/my-upcoming` | JWT | Prochains matchs (ligues user) |
| GET | `/events/results` | Public | Matchs terminés (paginé) |
| GET | `/events/:id` | Public | Détail d'un match |
| POST | `/events/:id/score` | JWT | Déclenche le scoring |

### Query params

**GET /events**
```
status?        : SCHEDULED | LIVE | FINISHED | SUSPENDED | CANCELLED | POSTPONED
sportSlug?     : football | basketball | tennis
competitionId? : UUID
trackedOnly?   : boolean
```

**GET /events/results**
```
sportSlug?     : football | basketball | tennis
competitionId? : UUID
limit?         : number
skip?          : number
trackedOnly?   : boolean
```

**GET /events/competitions**
```
sport? : football | basketball | tennis
```

### Format de réponse Fixture
```typescript
{
  id: string;
  externalId: string;
  sport: { slug: string };
  competition: { id: string; name: string; country: string; logo: string };
  home: { name: string; logo: string; score: number | null };
  away: { name: string; logo: string; score: number | null };
  scheduledAt: string;       // ISO8601
  status: FixtureStatus;
  minute?: number;
  period?: string;
  matchday?: number;
  round?: string;
  scores?: Array<{ period: string; home: number; away: number }>;
  events?: Array<{ type: string; minute: number; player: string; teamSide: string; detail: string }>;
}
```

### Règles métier
- `my-upcoming` : filtre les matchs des compétitions des ligues de l'utilisateur
- `trackedOnly=true` : retourne uniquement les compétitions avec `is_live_tracked=true`
- Le scoring (`POST /events/:id/score`) n'est possible que sur les matchs FINISHED

---

## 5. Module Predictions

### Endpoints

| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| POST | `/predictions` | JWT | Créer / modifier un pronostic |
| GET | `/predictions/me` | JWT | Mes pronostics |

### DTOs

**CreatePredictionDto**
```typescript
{
  fixtureId: string;          // UUID, requis
  leagueId?: string;          // UUID, optionnel
  prediction: Record<string, any>; // JSON sport-spécifique
}
```

**Exemples de prediction par sport :**
```json
// Football / Basketball / Rugby
{ "homeScore": 2, "awayScore": 1 }

// Tennis
{ "sets": [{ "home": 6, "away": 4 }, { "home": 7, "away": 5 }] }
```

### Logique métier (CreatePredictionUseCase)

1. Charger le fixture avec sport → `NotFoundException` si inexistant
2. Vérifier `status === SCHEDULED` → `BadRequestException`
3. Vérifier `now < fixture.scheduled_at` → `BadRequestException`
4. Valider la structure du pronostic via le validateur sport-spécifique → `BadRequestException`
5. **Upsert** : contrainte unique `[user_id, fixture_id, league_id]`

### Validateurs par sport

| Sport | Règles de validation |
|-------|---------------------|
| Football | `homeScore`, `awayScore` : entiers ≥ 0 |
| Basketball | `homeScore`, `awayScore` : entiers ≥ 0 |
| Tennis | `sets` : tableau de `{ home, away }` |
| Rugby | `homeScore`, `awayScore` : entiers ≥ 0 |

---

## 6. Module Leagues

### Endpoints

| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| POST | `/leagues` | JWT | Créer une ligue |
| POST | `/leagues/join` | JWT | Rejoindre par code |
| GET | `/leagues/me` | JWT | Mes ligues |
| GET | `/leagues/competitions` | JWT | Compétitions disponibles |
| GET | `/leagues/:id` | JWT | Détail (membres only) |
| GET | `/leagues/:id/leaderboard` | JWT | Classement (membres only) |
| GET | `/leagues/:id/seasons` | JWT | Compétitions de la ligue |
| PUT | `/leagues/:id/seasons` | JWT | MAJ compétitions (admin only) |
| DELETE | `/leagues/:id/leave` | JWT | Quitter la ligue |
| DELETE | `/leagues/:id` | JWT | Supprimer (créateur only) |

### DTOs

**CreateLeagueDto**
```typescript
{
  name: string;           // 1–100 chars
  description?: string;   // 1–500 chars
  type?: 'PUBLIC' | 'PRIVATE'; // défaut PRIVATE
  maxMembers?: number;    // min 2
  seasonIds?: string[];   // UUIDs des compétitions
}
```

**JoinLeagueDto**
```typescript
{
  inviteCode: string; // 8 chars alphanumériques
}
```

**UpdateSeasonsDto**
```typescript
{
  seasonIds: string[]; // UUIDs des compétitions
}
```

### Règles métier

| Opération | Règle |
|-----------|-------|
| Création | Le créateur est automatiquement ADMIN + premier membre |
| Code d'invitation | 8 caractères hexadécimaux, généré automatiquement |
| Rejoindre | Impossible si déjà membre, si ligue inactive, si max_members atteint |
| Quitter | Impossible pour le créateur |
| Supprimer | Réservé au créateur ; cascade sur membres, règles, pronostics liés |
| Modifier compétitions | Réservé à l'ADMIN (créateur) |
| Consulter détail/classement | Réservé aux membres |

---

## 7. Module Gamification

### Endpoints

| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| GET | `/leaderboard` | Public | Classement global/sport/compétition |
| GET | `/badges` | Public | Liste tous les badges |
| GET | `/badges/me` | JWT | Mes badges débloqués |

### Query params `/leaderboard`

```
scope    : GLOBAL | SPORT | COMPETITION (requis)
scopeId? : UUID (requis si scope != GLOBAL)
page?    : number (défaut 1)
limit?   : number (défaut 50)
```

### Format Leaderboard Entry
```typescript
{
  rank: number;
  user: { id: string; username: string; avatarUrl: string; level: number };
  totalPoints: number;
  predictionsCount: number;
  correctPredictions: number;
}
```

### Format Badge
```typescript
{
  id: string;
  name: string;
  description: string;
  iconUrl: string;
  sportSlug: string | null; // null = global
  rarity: 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
  condition: object; // JSON, critères de déverrouillage
  unlockedAt?: string; // présent dans /badges/me
}
```

---

## 8. Module Insights

### Endpoints

| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| GET | `/events/:eventId/insights` | Public | Insights d'un match |
| GET | `/insights` | Public | Liste (max 50, plus récents) |
| POST | `/insights` | JWT | Créer un insight |

**CreateInsightDto**
```typescript
{
  eventId?: string;    // UUID du fixture (optionnel)
  sportSlug: string;   // requis
  type: 'STAT' | 'INFO' | 'RUMOR';
  title: string;       // 1–200 chars
  content: string;     // texte long
  source?: string;
  sourceUrl?: string;
  reliability?: 'HIGH' | 'MEDIUM' | 'LOW'; // défaut MEDIUM
  expiresAt?: string;  // ISO8601
}
```

---

## 9. Module Scoring

### Déclenchement

Le scoring est déclenché par `POST /events/:id/score` (via EventsController).

### Logique (CalculatePointsForEventUseCase)

1. Charger le fixture (doit être FINISHED)
2. Charger tous les pronostics du fixture
3. Charger les règles de scoring (sport-spécifiques + globales)
4. Pour chaque pronostic :
   - Charger les overrides de règles de la ligue si applicable
   - Évaluer chaque règle via son `evaluator`
   - Calculer `points_earned` + `breakdown` (JSON détaillé)
   - Persister en base
5. Mettre à jour les rankings (3 scopes : GLOBAL, SPORT, COMPETITION)
6. Mettre à jour XP + niveau de l'utilisateur
7. Recalculer les rangs par fenêtre SQL (`ROW_NUMBER OVER total_points DESC`)

### Évaluateurs disponibles

| Clé | Description | Sport |
|-----|-------------|-------|
| `correct_winner` | Vainqueur correct (1/X/2) | Tous |
| `exact_score` | Score exact | Tous |
| `correct_goal_diff` | Différence de buts correcte | Football |
| `correct_method` | Méthode de victoire | Football |
| `correct_set_count` | Nombre de sets correct | Tennis |
| `correct_set_score` | Score par set correct | Tennis |
| `odds_multiplier` | Multiplicateur cote | Tous |
| `streak_bonus` | Bonus pronostics consécutifs | Tous |

### Catégories de règles

```
BASE    → points fondamentaux (vainqueur, score exact)
BONUS   → points additionnels (différence de buts, etc.)
STREAK  → bonus de série
PENALTY → malus
```

### XP & Niveaux

| Niveau | XP minimum |
|--------|-----------|
| 1 | 0 |
| 2 | 100 |
| 3 | 300 |
| 5 | 1 000 |
| 10 | 5 000 |
| 15 | 15 000 |
| 20 | 30 000 |
| 25 | 50 000 |

---

## 10. Module Live (WebSocket)

Le module Live de l'API est un **relais léger** — il expose uniquement un WebSocket Gateway en mode room-based. Le data-service (port 3001) est la source autoritaire pour les données live.

### Gateway

- **Namespace :** `/live`
- **Transport :** WebSocket (Socket.io)

### Événements

| Direction | Événement | Payload |
|-----------|-----------|---------|
| Client → Serveur | `subscribe:match` | `{ matchId: string }` |
| Client → Serveur | `unsubscribe:match` | `{ matchId: string }` |
| Serveur → Client | `subscribed` | `{ matchId: string }` |
| Serveur → Client | `score.updated` | `{ homeScore, awayScore, minute, period, updatedAt }` |

### Note architecture

En production, le mobile se connecte **directement au data-service** (port 3001) pour le live. Le WebSocket de l'API est maintenu pour les intégrations internes.

---

## 11. Schéma de base de données

### Schéma `public` (propriété de l'API)

#### Users & Auth

```sql
users
  id            UUID PK
  email         VARCHAR(255) UNIQUE NOT NULL
  username      VARCHAR(50) UNIQUE NOT NULL
  password_hash VARCHAR(255)        -- null pour OAuth-only
  first_name    VARCHAR(100) NOT NULL
  last_name     VARCHAR(100) NOT NULL
  date_of_birth DATE NOT NULL
  avatar_url    VARCHAR(500)
  xp            INTEGER DEFAULT 0
  level         INTEGER DEFAULT 1
  created_at    TIMESTAMPTZ
  updated_at    TIMESTAMPTZ

refresh_tokens
  id         UUID PK
  user_id    UUID FK → users.id CASCADE DELETE
  token      TEXT UNIQUE NOT NULL
  expires_at TIMESTAMPTZ NOT NULL
  created_at TIMESTAMPTZ

user_providers
  id            UUID PK
  user_id       UUID FK → users.id CASCADE DELETE
  provider      VARCHAR(50) NOT NULL  -- 'email' | 'google' | 'microsoft'
  access_token  TEXT
  refresh_token TEXT
  created_at    TIMESTAMPTZ
```

#### Predictions

```sql
predictions
  id             UUID PK
  user_id        UUID FK → users.id
  fixture_id     UUID FK → ds.ds_fixtures.id
  league_id      UUID FK → leagues.id  -- nullable
  prediction     JSONB NOT NULL         -- {homeScore, awayScore} ou sport-specific
  odds_snapshot  JSONB                  -- snapshot des cotes au moment du pronostic
  points_earned  INTEGER
  breakdown      JSONB                  -- {rule_key: {points, detail}, ...}
  created_at     TIMESTAMPTZ
  updated_at     TIMESTAMPTZ
  UNIQUE(user_id, fixture_id, league_id)
```

#### Leagues

```sql
leagues
  id          UUID PK
  name        VARCHAR(100) NOT NULL
  description VARCHAR(500)
  avatar_url  VARCHAR(500)
  type        ENUM('PUBLIC', 'PRIVATE') DEFAULT 'PRIVATE'
  creator_id  UUID FK → users.id
  invite_code VARCHAR(8) UNIQUE NOT NULL
  max_members INTEGER
  settings    JSONB
  is_active   BOOLEAN DEFAULT true
  created_at  TIMESTAMPTZ
  updated_at  TIMESTAMPTZ

league_members
  id           UUID PK
  league_id    UUID FK → leagues.id CASCADE DELETE
  user_id      UUID FK → users.id
  role         ENUM('ADMIN', 'MEMBER') DEFAULT 'MEMBER'
  total_points INTEGER DEFAULT 0
  rank         INTEGER
  joined_at    TIMESTAMPTZ
  UNIQUE(league_id, user_id)

league_competitions
  id             UUID PK
  league_id      UUID FK → leagues.id CASCADE DELETE
  competition_id UUID FK → ds.ds_competitions.id
  UNIQUE(league_id, competition_id)
```

#### Scoring

```sql
scoring_rules
  id             UUID PK
  sport_slug     VARCHAR(20)             -- null = toutes sports
  key            VARCHAR(50) UNIQUE NOT NULL
  label          VARCHAR(100) NOT NULL
  description    TEXT
  category       ENUM('BASE', 'BONUS', 'STREAK', 'PENALTY')
  default_points INTEGER NOT NULL
  evaluator      VARCHAR(50) NOT NULL    -- clé de l'évaluateur
  is_default     BOOLEAN DEFAULT true
  created_at     TIMESTAMPTZ

league_rules
  id        UUID PK
  league_id UUID FK → leagues.id CASCADE DELETE
  rule_id   UUID FK → scoring_rules.id
  points    INTEGER NOT NULL             -- override de default_points
  is_active BOOLEAN DEFAULT true
  UNIQUE(league_id, rule_id)
```

#### Gamification

```sql
badges
  id          UUID PK
  name        VARCHAR(100) UNIQUE NOT NULL
  description TEXT
  icon_url    VARCHAR(500)
  sport_slug  VARCHAR(20)               -- null = global
  condition   JSONB NOT NULL            -- critères de déverrouillage
  rarity      ENUM('COMMON', 'RARE', 'EPIC', 'LEGENDARY')
  created_at  TIMESTAMPTZ

user_badges
  id          UUID PK
  user_id     UUID FK → users.id
  badge_id    UUID FK → badges.id
  unlocked_at TIMESTAMPTZ
  UNIQUE(user_id, badge_id)

rankings
  id                   UUID PK
  user_id              UUID FK → users.id
  scope                ENUM('GLOBAL', 'SPORT', 'COMPETITION')
  scope_id             UUID               -- null si GLOBAL
  total_points         INTEGER DEFAULT 0
  rank                 INTEGER
  predictions_count    INTEGER DEFAULT 0
  correct_predictions  INTEGER DEFAULT 0
  updated_at           TIMESTAMPTZ
  UNIQUE(user_id, scope, scope_id)
  INDEX(scope, scope_id, total_points DESC)
```

#### Insights

```sql
event_insights
  id          UUID PK
  fixture_id  UUID FK → ds.ds_fixtures.id  -- nullable
  sport_slug  VARCHAR(20) NOT NULL
  type        ENUM('STAT', 'INFO', 'RUMOR')
  title       VARCHAR(200) NOT NULL
  content     TEXT NOT NULL
  source      VARCHAR(200)
  source_url  VARCHAR(500)
  reliability ENUM('HIGH', 'MEDIUM', 'LOW') DEFAULT 'MEDIUM'
  expires_at  TIMESTAMPTZ
  created_at  TIMESTAMPTZ
  INDEX(fixture_id)
  INDEX(sport_slug, type)
```

### Schéma `ds` (lecture seule pour l'API)

Voir `specs-techniques-data-service.md` pour le schéma complet.

---

## 12. Gestion des erreurs

| Code HTTP | Exception NestJS | Cas d'usage |
|-----------|-----------------|-------------|
| 400 | `BadRequestException` | Données invalides, statut fixture incorrect, timing dépassé |
| 401 | `UnauthorizedException` | Token invalide, credentials incorrects |
| 403 | `ForbiddenException` | Non membre de la ligue, non admin |
| 404 | `NotFoundException` | Ressource inexistante |
| 409 | `ConflictException` | Email/username déjà utilisé |

Format de réponse d'erreur standard NestJS :
```json
{
  "statusCode": 400,
  "message": "Fixture is not in SCHEDULED status",
  "error": "Bad Request"
}
```

---

## 13. Cross-cutting concerns

### Guard JWT global

- Appliqué globalement via `APP_GUARD`
- Lit l'`Authorization: Bearer <token>` header
- Injecte l'utilisateur dans `request.user`
- Routes publiques marquées `@Public()`

### Routes publiques (@Public)

```
POST /auth/register
POST /auth/login
POST /auth/refresh
POST /auth/google
POST /auth/microsoft
GET  /events*
GET  /leaderboard
GET  /badges
GET  /insights
```

### Décorateur @CurrentUser

```typescript
@CurrentUser('sub') userId: string
// Extrait le user ID du payload JWT
```

### Pagination

| Endpoint | Params | Défaut |
|----------|--------|--------|
| `/leaderboard` | `page`, `limit` | page=1, limit=50 |
| `/events/results` | `limit`, `skip` | pas de défaut |

### Seed data

Au démarrage, l'API peut seeder :
- Badges prédéfinis (`SeedBadgesModule`)
- Règles de scoring par sport (`SeedScoringRulesModule`)
- Compétitions initiales (`SeedCompetitionsModule`)
- Sports de base (`SeedSportsModule`)
