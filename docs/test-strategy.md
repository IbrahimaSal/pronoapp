# Stratégie de tests — PronoApp data-service

> Document de référence pour les décisions de test. Mis à jour au fil des sessions.

---

## Ce qui est déjà en place

| Type | Fichier | Couverture |
|---|---|---|
| **Unitaire** | `fixture-upsert.service.spec.ts` | `FixtureUpsertService` — création, skipLive, transitions, tennis |
| **Intégration DB** | `fixture.repository.integration.spec.ts` | `FixtureRepository` — upsert, watermark, stale/zombie, count |

Lancement :
```bash
make test-ds        # tous les tests (Docker requis pour intégration)
make test-ds-unit   # unitaires uniquement (sans Docker)
```

---

## Niveaux de test identifiés

### Niveau 1 — Unitaire ✅ (en place)
**Quoi** : logique pure, transformations, règles métier
**Outil** : Jest + mocks
**Vitesse** : < 2s
**Cibles prioritaires** :
- `FixtureUpsertService` ✅
- `FootballAdapter.toFixtureStatus()` — règles de status AllSports → DB
- `FixtureStateMachine.transition()` — transitions autorisées/refusées
- `StaleResolverConsumer.resolveStale()` — logique watermark/cutoff/zombie

---

### Niveau 2 — Intégration DB ✅ (en place)
**Quoi** : repository + vraie base PostgreSQL (testcontainers)
**Outil** : Jest + `@testcontainers/postgresql` + Prisma migrate
**Vitesse** : ~7s (container réutilisé dans la suite)
**Cibles prioritaires** :
- `FixtureRepository` ✅
- `SyncLogRepository` (à faire)

---

### Niveau 3 — Consumer integration test (à décider)
**Quoi** : tester `SyncDailyConsumer.process()` ou `StaleResolverConsumer.process()` de bout en bout
**Stack** :
- Vraie DB (testcontainers PostgreSQL)
- Vrai `FixtureRepository`
- `AllSportsApiService` **mocké** → fixtures contrôlées
- BullMQ `Queue` **mocké** → pas besoin de Redis
- Appel direct `consumer.process(fakeJob)`

**Scénarios envisagés** :

| Scénario | Consumer | Ce qu'on vérifie |
|---|---|---|
| Nouveau match SCHEDULED | `SyncDailyConsumer` | fixture créée en DB |
| Match passe SCHEDULED → LIVE | `SyncDailyConsumer` | `stateMachine.transition()` appelé, Redis hash set |
| Match passe LIVE → FINISHED | `SyncDailyConsumer` | status FINISHED, enrichment job enqueued |
| skipLive=true (mode today) | `SyncDailyConsumer` | fixture LIVE non écrasée |
| Fixtures stale → résolution via API | `StaleResolverConsumer` | watermark avancé, statuts mis à jour |
| Fixtures zombie (API vide, >24h) | `StaleResolverConsumer` | force-close → FINISHED |

**Pro** : couvre la logique métier critique sans Redis ni scheduler
**Con** : setup un peu plus complexe que les tests unitaires
**Décision** : ⏳ à prendre

---

### Niveau 4 — E2E complet (à décider)
**Quoi** : NestJS `TestingModule` complet, vraie DB + vrai Redis, job ajouté en queue, on attend le traitement
**Outil** : `@nestjs/testing` + testcontainers PostgreSQL + Redis
**Vitesse** : ~15-20s, risque de flakiness sur timing
**Décision** : ⏳ à prendre — probablement pas prioritaire si niveau 3 est en place

---

### Niveau 5 — Smoke test manuel (déjà possible)
**Quoi** : appels HTTP sur endpoints admin pour déclencher un sync, vérifier logs et DB
**Outil** : `make` commands
**Usage** : validation rapide en dev/staging, pas en CI

```bash
# Exemples à implémenter
make sync-now        # POST /admin/sync/today
make stale-resolve   # POST /admin/stale-resolver/trigger
```

---

## Règles

- Les tests d'intégration (niveau 2+) nécessitent Docker Desktop démarré
- Toujours passer `DOCKER_HOST=unix:///var/run/docker.sock` (inclus dans `make test-ds`)
- Prisma doit être isolé dans les repositories — jamais de `PrismaService` direct dans les services (voir memory `feedback_architecture_persistence`)
- `pnpm` uniquement, jamais `npx`
