# Sync Results — Spécification

## Vue d'ensemble

Le système de synchronisation des données sportives fonctionne en deux modes :

| Mode | Script | Quand |
|---|---|---|
| **First Seed** (t=0) | `seed.ts` | Installation initiale sur un nouvel environnement |
| **Update Seed** | `update-seed.ts` | Mise à jour manuelle incrémentale |

---

## API Source

**AllSportsAPI v2**

| Sport | Endpoint | Clé env |
|---|---|---|
| Football | `https://apiv2.allsportsapi.com/football/` | `ALLSPORTS_FOOTBALL_KEY` |
| Basketball | `https://apiv2.allsportsapi.com/basketball/` | `ALLSPORTS_KEY` |
| Tennis | `https://apiv2.allsportsapi.com/tennis/` | `ALLSPORTS_KEY` |

**Paramètres communs :**
```
GET https://apiv2.allsportsapi.com/{sport}/?met=Fixtures&APIkey={key}&leagueId={id}&from={YYYY-MM-DD}&to={YYYY-MM-DD}
```

**Rate limit :** 1 requête/seconde (pause automatique entre chaque compétition).

---

## Compétitions trackées

Définies dans `competitions.json` à la racine du projet.
Les entrées avec `allsports_id: "TBD_CHECK"` sont ignorées.

| Sport | Compétitions |
|---|---|
| FOOTBALL | UCL, UEL, UECL, Premier League, FA Cup, EFL Cup, La Liga, Copa del Rey, Bundesliga, DFB Pokal, Serie A, Coppa Italia, Ligue 1, Coupe de France, Eredivisie, KNVB Beker, Primeira Liga, Taça de Portugal |
| BASKETBALL | NBA, EuroLeague |
| TENNIS | Australian Open, Roland Garros, Wimbledon, US Open, 9× ATP Masters 1000 |

---

## [1] First Seed — `seed.ts`

### Objectif
Remplissage initial complet de la base `ds` à t=0.
Couvre **toute la saison en cours** pour chaque compétition.

### Plages de saison
| Sport | De | À |
|---|---|---|
| Football | `{année-1}-08-01` | `{année}-07-31` |
| Basketball | `{année-1}-10-01` | `{année}-07-31` |
| Tennis | `{année}-01-01` | `{année}-12-31` |

### Commandes
```bash
make db-seed                        # seed complet
make db-seed ARGS=--clean           # vide les fixtures avant seed
```

Ou directement :
```bash
pnpm data-service:seed              # seed complet
pnpm data-service:seed --clean      # clean + seed
```

### Option `--clean`
Supprime uniquement les fixtures avec status `FINISHED`, `SCHEDULED`, `POSTPONED`, `CANCELLED`.
Ne supprime **pas** les fixtures `LIVE`.
Ne supprime **pas** les sports ni les compétitions.

### Marque en base (ds_sync_logs)
À chaque exécution, un enregistrement est créé dans `ds.ds_sync_logs` :

```
type         : FIRST_SEED
executed_at  : timestamp précis (à la seconde)
competitions : nombre de compétitions traitées
fixtures     : nombre de fixtures upsertées
details      : JSON { FOOTBALL: {...}, BASKETBALL: {...}, TENNIS: {...} }
```

Requête pour consulter l'historique :
```sql
SELECT type, executed_at, competitions, fixtures
FROM ds.ds_sync_logs
ORDER BY executed_at DESC;
```

### Tables impactées
- `ds.ds_sports` — upsert (3 sports)
- `ds.ds_competitions` — upsert par `(sport_id, external_id)`
- `ds.ds_fixtures` — upsert par `(sport_id, external_id)`
- `ds.ds_sync_logs` — insert

---

## [2] Update Seed — `update-seed.ts`

### Objectif
Synchronisation incrémentale par **sport** (pas par compétition).
Couvre uniquement le passé : du dernier log connu jusqu'à aujourd'hui.
Les matchs futurs sont couverts par un job séparé (update-by-competition, 00h quotidien).

### Commandes
```bash
make db-update-seed      # sync incrémental (fenêtre déduite des logs)
```

Ou directement :
```bash
pnpm data-service:update-seed
```

### Déduction de la fenêtre `from → to`

| Cas | `from` | `to` |
|---|---|---|
| Log `UPDATE_SEED` existant pour ce sport | `to_date` du dernier log | aujourd'hui |
| Aucun `UPDATE_SEED` mais `FIRST_SEED` en base | date du dernier `FIRST_SEED` | aujourd'hui |
| Aucun log du tout | `today - 14` | aujourd'hui |

### Découpage en chunks (limite AllSports : 15j max)

Si la fenêtre dépasse 15 jours, elle est automatiquement découpée en tranches de 15j.
Ex : fenêtre de 40j → 3 requêtes (15j + 15j + 10j).

### Requête AllSports

```
GET https://apiv2.allsportsapi.com/{sport}/?met=Fixtures&APIkey={key}&from={YYYY-MM-DD}&to={YYYY-MM-DD}
```

**Sans `leagueId`** → retourne tous les fixtures du sport pour la fenêtre.
Les fixtures sont ensuite distribués aux compétitions trackées via `event_league_id`.

### Comportement
- **Ne vide pas** la base
- Upsert uniquement (crée si absent, met à jour si présent)
- Fixtures de compétitions non trackées → ignorés silencieusement
- **1 log `UPDATE_SEED` par compétition** après chaque exécution

### Tables impactées
- `ds.ds_fixtures` — upsert
- `ds.ds_sync_logs` — insert (1 ligne par compétition trackée)

---

## Schéma ds_sync_logs

```prisma
model DsSyncLog {
  id             String    @id @default(uuid())
  type           SyncType               // FIRST_SEED | UPDATE_SEED
  sport          String?                // FOOTBALL | BASKETBALL | TENNIS (null pour FIRST_SEED global)
  competition_id String?                // FK vers ds_competitions.id (null pour FIRST_SEED)
  from_date      DateTime?              // début de la fenêtre syncée
  to_date        DateTime?              // fin de la fenêtre syncée
  executed_at    DateTime               // timestamp d'exécution
  competitions   Int                    // nb compétitions traitées (1 pour UPDATE_SEED par comp)
  fixtures       Int                    // nb fixtures upsertées
  details        Json?                  // détail libre (FIRST_SEED uniquement)
}

enum SyncType {
  FIRST_SEED
  UPDATE_SEED
}
```

Requête pour consulter l'historique update-seed par sport :
```sql
SELECT sport, competition_id, from_date, to_date, fixtures, executed_at
FROM ds.ds_sync_logs
WHERE type = 'UPDATE_SEED'
ORDER BY executed_at DESC;
```

---

## Ordre d'exécution (nouvel environnement)

```bash
make db-init          # migrations Prisma ds + generate clients
make db-push          # push schema public (api)
make db-push-ds       # push schema ds si colonnes manquantes
make db-seed          # first seed t=0
```

Ensuite, pour mettre à jour ponctuellement :
```bash
make db-update-seed
```
