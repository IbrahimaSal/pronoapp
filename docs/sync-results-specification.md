# Sync Results — Spécification fonctionnelle

> **Version** : 1.1
> **Date** : 2026-03-18
> **Statut** : Draft

---

## Table des matières

1. [Contexte et objectifs](#1-contexte-et-objectifs)
2. [Contraintes](#2-contraintes)
3. [Architecture des jobs](#3-architecture-des-jobs)
4. [Job 1 — sync-daily](#4-job-1--sync-daily)
5. [Job 2 — stale-resolver](#5-job-2--stale-resolver)
6. [Job 3 — livescore](#6-job-3--livescore)
7. [Règles de transition de statut](#7-règles-de-transition-de-statut)
8. [Règles métier par sport](#8-règles-métier-par-sport)
9. [Intégrité des données — Watermark et base saine](#9-intégrité-des-données--watermark-et-base-saine)
10. [Budget API](#10-budget-api)
11. [Cas limites](#11-cas-limites)

---

## 1. Contexte et objectifs

### Source de données
- **Provider unique** : AllSports API (`apiv2.allsportsapi.com`)
- **Sports couverts** : Football, Basketball, Tennis
- **Clé API** : une seule clé, quota 260 appels/heure

### Objectifs
| Objectif | Valeur cible |
|---|---|
| Lag maximum sur un résultat terminé | **< 10 minutes** |
| Lag maximum sur un score live | **< 60 secondes** |
| Appels API minimisés | Oui — principe incrémental |
| Robustesse aux pannes | Oui — filet de sécurité stale-resolver |

### Principe fondamental
> Le calendrier des matchs est connu à l'avance. Tout match `SCHEDULED` dont `scheduled_at < NOW() - threshold` est **périmé** (stale) et doit être rafraîchi. Les appels API pour les résultats ne doivent cibler **que la fenêtre temporelle non encore traitée**, pas l'ensemble de la base.

---

## 2. Contraintes

### API AllSports
- **Quota** : 260 appels/heure
- **Endpoint fixtures** : `met=Fixtures&from=DATE&to=DATE` — retourne tous les matchs d'une plage de dates (SCHEDULED + LIVE + FINISHED)
- **Endpoint livescore** : `met=Livescore` — retourne uniquement les matchs en cours au moment de l'appel
- **Filtrage par league** : paramètre `leagueId` disponible
- **Filtrage par match** : paramètre `matchId` disponible
- **Pas de filtre `updated_since`** : l'API ne supporte que des plages de dates, pas de delta

### Base de données
- Table : `ds.ds_fixtures`
- Statuts possibles : `SCHEDULED` | `LIVE` | `FINISHED` | `POSTPONED` | `CANCELLED`
- Un match ne peut pas repasser de `FINISHED` à `SCHEDULED` (transition interdite)
- Un match ne peut pas repasser de `LIVE` à `SCHEDULED` (transition interdite)
- `SCHEDULED → FINISHED` autorisé (stale-resolver, match non détecté LIVE)

### Compétitions trackées
- Seules les compétitions avec `is_live_tracked = true` sont concernées
- Liste définie dans `ds.ds_competitions`

---

## 3. Architecture des jobs

```
┌─────────────────────────────────────────────────────────────┐
│                        BullMQ                               │
│                                                             │
│  ┌──────────────┐   ┌──────────────┐   ┌────────────────┐  │
│  │  sync-daily  │   │stale-resolver│   │   livescore    │  │
│  │  03h+10min   │   │  (10 min)    │   │  (30s si live) │  │
│  └──────┬───────┘   └──────┬───────┘   └───────┬────────┘  │
│         │                  │                    │           │
└─────────┼──────────────────┼────────────────────┼───────────┘
          │                  │                    │
          ▼                  ▼                    ▼
   Futur proche        Matchs périmés       Scores temps réel
   (today → +7j)   (SCHEDULED > threshold)  (LIVE uniquement)
```

### Responsabilités

| Job | Rôle | Ce qu'il NE fait PAS |
|---|---|---|
| `sync-daily` | Maintenir le calendrier à venir | Rafraîchir les résultats passés |
| `stale-resolver` | Résoudre les matchs périmés (fenêtre incrémentale) | Toucher les matchs déjà FINISHED |
| `livescore` | Scores en temps réel | Mettre à jour le calendrier |

---

## 4. Job 1 — sync-daily

### Déclenchement
3 conditions déclenchent ce job, **indépendamment** :

| Trigger | Moment | Objectif |
|---|---|---|
| **Cron fixe** | Tous les jours à **03h00** | Rafraîchir le calendrier de la semaine à venir |
| **Cold start** | Au démarrage du service | Garantir des données fraîches après un redémarrage |
| **Polling léger** | Toutes les **10 minutes** | Rafraîchir le statut des matchs du jour en cours |

### Condition sur le polling 10 min
> Le polling de 10 min ne fait un appel API que si des matchs sont programmés aujourd'hui.
```
Si COUNT(ds_fixtures WHERE scheduled_at::date = TODAY) = 0 → skip, 0 appel API
Sinon → fetch AllSports today → today
```

### Logique complète

```
[Cron 03h00 + Cold start]  →  mode: "full"
  Pour chaque sport :
    1. Fetch AllSports : from=TODAY, to=TODAY+7
    2. Upsert toutes les fixtures retournées
    3. Si nb_LIVE > 0 → déclencher livescore queue

[Polling 10min]  →  mode: "today"
  Pour chaque sport :
    1. Si aucun match aujourd'hui en DB → skip
    2. Fetch AllSports : from=TODAY, to=TODAY
    3. Pour chaque fixture retournée :
       a. Si fixture LIVE en DB → skip (livescore prend le relai)
       b. Sinon → upsert (statut + score)
    4. Si nb_LIVE > 0 → déclencher livescore queue
```

### Ce que ce job NE couvre PAS
- Les matchs dont la date est **antérieure à aujourd'hui** → délégué au `stale-resolver`

---

## 5. Job 2 — stale-resolver

### Déclenchement
- **Fréquence** : toutes les 10 minutes
- **Condition de déclenchement** : seulement si des fixtures stale existent dans la fenêtre watermark → cutoff

### Définition d'une fixture périmée (stale)
```sql
SELECT DISTINCT DATE(f.scheduled_at) AS match_date
FROM ds.ds_fixtures f
JOIN ds.ds_competitions c ON c.id = f.competition_id
JOIN ds.ds_sports s ON s.id = f.sport_id
WHERE f.status IN ('SCHEDULED', 'LIVE')   -- LIVE inclus : fixtures bloquées (service down)
  AND f.sport_id = $sport_id
  AND f.scheduled_at >= $watermark          -- borne basse : dernier cutoff traité
  AND f.scheduled_at < NOW() - $threshold   -- borne haute : cutoff actuel
  AND c.is_live_tracked = true
```

> **Pourquoi inclure LIVE ?** Si le service était down au moment où un match s'est terminé, le livescore consumer n'a pas pu détecter la fin. La fixture reste bloquée en `LIVE` indéfiniment. Le stale-resolver prend le relai : ces fixtures sont passées leur threshold, elles ne sont plus réellement live.

### Mécanisme watermark (sync incrémentale)

> **Principe** : après chaque run réussi, la borne basse du prochain scan avance. On ne retouche jamais les dates déjà traitées.

```
stale_watermark (par sport, persisté en DB dans ds.ds_sports)
  │
  ▼
  [watermark]────────────────────────[cutoff = NOW() - threshold]
       ↑                                        ↑
  dernier cutoff traité              borne haute du run actuel
  (ex: 2026-03-18T15:00Z)           (ex: 2026-03-18T15:10Z)
```

- **Premier run** (watermark = NULL) : scan depuis l'epoch → traite tout l'historique → base saine
- **Après chaque run réussi** : `stale_watermark = NOW() - threshold`
- **Crash / restart** : watermark lu en base → reprise exacte là où on s'était arrêté
- **Pas de Redis** : le watermark est en base (`ds.ds_sports.stale_watermark`) pour survivre aux crashes

### Logique complète

```
Pour chaque sport :
  1. Lire stale_watermark depuis ds_sports (NULL si premier run)
  2. cutoff = NOW() - threshold(sport)
  3. Requête DB → liste des dates dans [watermark, cutoff[
  4. Si liste vide → 0 appel API, stop pour ce sport
  5. Pour chaque date :
     a. 1 appel AllSports : getFixtures(sport, date, date)
     b. Si réponse vide :
        - Si date < NOW() - 24h → clôture forcée (voir politique zombie)
        - Sinon → logger warning, ne rien écraser
     c. Si réponse non vide → upsert chaque fixture (state machine protège FINISHED)
  6. Après run complet sans erreur : UPDATE ds_sports SET stale_watermark = cutoff
  7. Log structuré : { sport, watermark, cutoff, dates, api_calls, updated, zombies_closed }
```

> **Important** : le watermark n'est mis à jour qu'après le traitement complet de toutes les dates.
> En cas d'erreur partielle, le run suivant reprend depuis l'ancien watermark.

### Politique de clôture forcée (fixtures zombie)

> Une fixture `SCHEDULED` depuis plus de 24h malgré le stale-resolver est considérée **zombie** — AllSports ne peut plus la résoudre. Elle est clôturée de force.

```
Condition : date < NOW() - 24h ET AllSports retourne liste vide

Action :
  Pour chaque fixture SCHEDULED sur cette date + sport :
    → stateMachine.transition(id, FINISHED, { homeScore: null, awayScore: null })
    → logger WARN { fixtureId, externalId, reason: "zombie-force-close" }
```

- Score : null (résultat inconnu)
- Statut final : `FINISHED` (état terminal, évite les loops)
- Le match sera exclu des prochains scans (FINISHED ne passe jamais en SCHEDULED)

### Règles de protection
- **Jamais** rétrograder un statut (FINISHED → SCHEDULED interdit, gardé par la state machine)
- **Jamais** écraser un score existant non-null avec null
- Un match `POSTPONED` ou `CANCELLED` reste dans cet état définitivement
- Le watermark n'avance que si le run est complet (pas d'erreur non récupérée)

### Exemple concret
```
18h10 — stale-resolver tourne (football)
→ stale_watermark = 2026-03-18T15:00Z (run précédent à 18h00)
→ cutoff = 2026-03-18T15:10Z
→ Fenêtre : [15:00Z → 15:10Z] = matchs programmés entre 18h00 et 18h10 (heure locale)
→ 0 fixture SCHEDULED dans cette fenêtre → 0 appel API

22h00 — stale-resolver tourne (football)
→ stale_watermark = 2026-03-18T15:00Z
→ Detects : Sporting vs Bodø/Glimt (SCHEDULED, 18h45 → UTC 17:45)
→ 17:45 ∈ [15:00, 19:00[ ✓
→ 1 appel API : getFixtures(FOOTBALL, 2026-03-18, 2026-03-18)
→ Reçoit : Sporting 0-1 Bodø/Glimt, status=Finished
→ Upsert : SCHEDULED → FINISHED, score 0-1
→ stale_watermark = 2026-03-18T19:00Z
→ Coût : 1 appel API
```

---

## 6. Job 3 — livescore

### Déclenchement
- **Condition** : déclenché par `sync-daily` ou `stale-resolver` quand `live_count > 0`
- **Fréquence** : toutes les 30 secondes tant qu'il y a des matchs live
- **Auto-stop** : s'arrête quand `live_count = 0`

### Pathway LIVE → FINISHED (deux mécanismes)

```
Mécanisme 1 — Détection directe dans le feed
  AllSports retourne le match avec event_status = "Finished"
  → stateMachine.transition(FINISHED) immédiatement ✓
  → Délai : < 30 secondes

Mécanisme 2 — Détection par disparition du feed (missed-cycle fallback)
  Match LIVE en DB mais absent du feed AllSports pendant 2 cycles consécutifs
  → Fetch individuel getFixtureById(external_id)
  → stateMachine.transition(newStatus)
  → Délai : 2 × 30s = ~60 secondes
```

### Logique complète
```
Pour chaque sport :
  1. getLivescore(sport) → rawFixtures
  2. Pour chaque fixture dans rawFixtures :
     - Si newStatus ≠ status DB → stateMachine.transition(id, newStatus, liveHash)
     - Si newStatus = LIVE → updateLiveHash(id, liveHash)
     - Écriture Redis : live:score:allsports-{sport}-{externalId}
  3. Pour chaque LIVE en DB absent du feed :
     - missedCycles[id]++
     - Si missedCycles[id] >= 2 :
         → getFixtureById(external_id) → transition → missedCycles.delete(id)
  4. Mise à jour Redis live-count
```

### Ce que ce job NE couvre PAS
- Un match qui n'a **jamais été détecté LIVE** (service down au moment du coup d'envoi)
  → Ce match reste SCHEDULED → résolu par le `stale-resolver`

---

## 7. Règles de transition de statut

```
SCHEDULED ──────────────────────────────► LIVE
     │                                     │
     │ (match non détecté live,            │ (fin du match)
     │  résolu par stale-resolver)         │
     │                                     ▼
     └────────────────────────────────► FINISHED

SCHEDULED ──► POSTPONED  (report, décision externe)
SCHEDULED ──► CANCELLED  (annulation)

Transitions INTERDITES :
  FINISHED  ──► SCHEDULED  ✗
  FINISHED  ──► LIVE       ✗
  LIVE      ──► SCHEDULED  ✗
```

### Mapping statuts AllSports → DB

#### Football
| AllSports `event_status` | Statut DB |
|---|---|
| `""` (vide) + `scheduled_at` futur | `SCHEDULED` |
| `"1st Half"`, `"2nd Half"`, `"HT"`, `"Extra Time"`, `"45+N"`, `"90+N"` | `LIVE` |
| `"Finished"` | `FINISHED` |
| `"Postponed"` | `POSTPONED` |
| `"Cancelled"`, `"Abandoned"` | `CANCELLED` |

#### Basketball
| AllSports `event_status` | Statut DB |
|---|---|
| `""` + futur | `SCHEDULED` |
| `"Q1"`, `"Q2"`, `"Q3"`, `"Q4"`, `"OT"`, `"HT"` | `LIVE` |
| `"Finished"` | `FINISHED` |

#### Tennis
| AllSports `event_status` | Statut DB |
|---|---|
| `""` + futur | `SCHEDULED` |
| `"In Progress"` | `LIVE` |
| `"Finished"` | `FINISHED` |

### Score live vs final
- **Pendant le match** : utiliser `event_live_result` (si non null)
- **Match terminé** : utiliser `event_final_result`
- **Règle** : `event_live_result ?? event_final_result`

---

## 8. Règles métier par sport

### Football
- **Durée estimée** : 105 min (90 + 15 buffer) → stale après `scheduled_at + 3h`
- **Prolongations** : peuvent ajouter 30 min → buffer de 3h couvre ce cas
- **Compétitions trackées** : uniquement `is_live_tracked = true`

### Basketball
- **Durée estimée** : 2h30 → stale après `scheduled_at + 3h`
- **Overtime** : compris dans le buffer de 3h

### Tennis
- **Durée variable** : peut durer 5h pour un Grand Chelem
- **Stale threshold** : `scheduled_at + 5h` (exception tennis)

---

## 9. Intégrité des données — Watermark et base saine

### Problème
Sans borne inférieure sur le scan stale, le stale-resolver peut re-fetcher indéfiniment des dates anciennes si une fixture reste `SCHEDULED` en base par erreur (crash, réponse API vide). Cela consomme inutilement le quota API et crée du bruit dans les logs.

### Solution : watermark persistant par sport

Le watermark est stocké dans **`ds.ds_sports.stale_watermark`** (colonne `TIMESTAMPTZ`, nullable).

```sql
ALTER TABLE ds.ds_sports ADD COLUMN stale_watermark TIMESTAMPTZ;
```

| Cas | Comportement |
|---|---|
| `stale_watermark = NULL` | Premier run — scan depuis l'epoch (toute l'histoire) |
| `stale_watermark = T` | Scan uniquement depuis T (fenêtre incrémentale) |
| Crash entre run et update watermark | Watermark non avancé → prochain run reprend depuis l'ancien watermark |
| Restart service | Watermark lu en base → reprise exacte |

### Garantie de base saine au démarrage

> Le **premier run** (watermark NULL) fait office de migration : il scanne et résout tout l'historique. Ce n'est qu'après ce run complet et propre que le watermark est initialisé. Les runs suivants sont purement incrémentiels.

**Vérification manuelle post-premier-run :**
```sql
-- Doit retourner 0 (toutes les fixtures stale ont été résolues)
SELECT COUNT(*)
FROM ds.ds_fixtures f
JOIN ds.ds_competitions c ON c.id = f.competition_id
WHERE f.status = 'SCHEDULED'
  AND f.scheduled_at < NOW() - INTERVAL '3 hours'
  AND c.is_live_tracked = true;
```

### Politique zombie (fixtures irrésolues)

Si AllSports retourne une réponse vide pour une date ET que cette date est antérieure à `NOW() - 24h`, les fixtures `SCHEDULED` restantes sur cette date sont clôturées de force :

- **Statut** → `FINISHED`
- **Score** → `null` (résultat inconnu)
- **Log** → `WARN zombie-force-close { fixtureId, externalId, sport, date }`

Cette règle garantit qu'aucune fixture ne reste éternellement en `SCHEDULED` et ne bloque le watermark.

### Schéma de persistance

```
ds.ds_sports
  id              UUID
  slug            SportType
  stale_watermark TIMESTAMPTZ  ← null = premier run, sinon = dernier cutoff traité
```

---

## 10. Budget API

### Consommation estimée

| Job | Fréquence | Appels/heure (normal) | Appels/heure (jour de matchs) |
|---|---|---|---|
| sync-daily (aujourd'hui) | 6×/h × 3 sports | 18 | 18 |
| sync-daily (full, 1×/j) | 1×/j × 3 sports | ~0 | ~0 |
| stale-resolver | 6×/h × fenêtre incrémentale | 0 (hors matchs) | 3-12 |
| livescore | variable | 0 (hors matchs) | 20-60 |
| **Total** | | **~18/h** | **~40-90/h** |

> Le passage du polling 5min → 10min + l'approche incrémentale du stale-resolver réduit la consommation de ~50% par rapport à l'estimation initiale.

### Quota disponible
- **Limite** : 260 appels/heure
- **Usage max estimé** : ~90/h (jour de matchs chargé)
- **Marge** : ~170 appels/heure de réserve ✓

---

## 11. Cas limites

| Cas | Comportement attendu |
|---|---|
| Match reporté (POSTPONED) | AllSports retourne `event_status=Postponed` → DB = POSTPONED, score null |
| Match annulé après le coup d'envoi | AllSports retourne `Abandoned` → DB = CANCELLED |
| Prolongations / tirs au but | Toujours dans le buffer de 3h, livescore gère le score |
| Service down pendant un match | stale-resolver détecte le SCHEDULED périmé à la prochaine exécution (< 10min) |
| AllSports retourne liste vide (date < 24h) | Logger warning, ne rien écraser, watermark n'avance pas |
| AllSports retourne liste vide (date > 24h) | Clôture forcée zombie → FINISHED score null |
| Score null dans la réponse | Ne pas écraser un score existant non-null |
| Double exécution simultanée | Upsert idempotent par `external_id` (ON CONFLICT) |
| Tennis durée > 3h | Threshold spécifique à 5h pour le tennis |
| Crash entre run et update watermark | Watermark non avancé → run suivant rejoue la même fenêtre (idempotent) |
| Premier démarrage (watermark NULL) | Scan complet depuis l'epoch, base assainie, watermark initialisé |

---

## À implémenter

- [x] **stale-resolver consumer** : consumer BullMQ `stale-resolver`
- [x] **Threshold par sport** : 3h football/basket, 5h tennis
- [x] **Protection anti-régression** : `SCHEDULED → FINISHED` autorisé, `FINISHED → *` interdit
- [x] **Scheduling** : cron 03h00 (full), 10min (today), 10min (stale-resolver), 30s (livescore)
- [x] **Monitoring** : log structuré `{ sport, watermark, cutoff, dates, api_calls, updated }`
- [ ] **Watermark en base** : colonne `stale_watermark` sur `ds_sports` + migration Prisma
- [ ] **Logique watermark dans stale-resolver** : lecture/écriture watermark + politique zombie
- [ ] **Migration Prisma** : `pnpm prisma migrate dev` ou `pnpm prisma db push`
- [ ] **Vérification base saine** : query SQL post-premier-run (0 SCHEDULED stale)
