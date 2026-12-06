# Vue d'ensemble de l'architecture — MatchFlair

> **Statut :** document vivant. Dernière vérification dans le code : 2026-12-06.
> Les faits cités renvoient au code ; les motivations non documentées sont marquées « à confirmer ».

## Objectif métier

Application de pronostics sportifs entre amis : ligues privées, pronostics sur des matchs réels (football), points
calculés par des règles configurables, classements et badges. Clients : application Android (React Native) et web
(Next.js).

## Composants

```
                     ┌──────────────── EC2 t3.small (eu-west-3), docker compose ────────────────┐
 Navigateur ──HTTPS──┤ Caddy ──> web (Next.js, BFF) ──Bearer──> api (NestJS :3000)               │
 App Android ─HTTPS──┤ Caddy ──────────────────────────────────> api                              │
 Navigateur/App ─WS──┤ Caddy ──> data-service (NestJS :3001, socket.io /live, SSE)               │
                     │            │   ▲                         │                                │
                     │            │   └── Redis pub/sub ────────┘ fixture:<id>:events            │
                     │            │       Redis (BullMQ, sessions web:session:*)                  │
                     └────────────┼───────────────────────────────────────────────────────────────┘
                                  │                       │
                     football-data.org v4          Neon PostgreSQL (Londres)
                     (offre gratuite)              schéma public (API) + schéma ds (data-service)
```

| Composant | Responsabilité | Code |
|---|---|---|
| **api** | Comptes, ligues, pronostics, calcul des points, classements, administration | `api/` |
| **data-service** | Synchronisation des calendriers et scores, machine à états des matchs, diffusion du direct | `data-service/` |
| **web** | Interface web, BFF : garde les jetons côté serveur, session Redis derrière un cookie opaque | `web/` |
| **mobile** | Application Android (React Native, Hermes) | `mobile/` |
| **libs/shared** | Types de contrat, i18n, formats partagés entre mobile et web | `libs/shared/` |
| **Caddy** | HTTPS, routage par domaine, blocage des routes `/api/v1/admin/*` du data-service | `deploy/Caddyfile` |

## Données

- Une seule base Neon, deux schémas : `ds` (fixtures, compétitions, sports, journaux de synchronisation) possédé par
  le data-service, `public` (utilisateurs, ligues, pronostics, règles) possédé par l'API.
- L'API déclare `schemas = ["public", "ds"]` et redéclare les modèles `ds` (`DsFixture`, `DsCompetition`…) pour lire
  les matchs et les relier aux pronostics, sans posséder leurs migrations (`api/prisma/schema.prisma`). Voir
  [ADR-002](./adr/ADR-002-base-partagee-schema-ds.md).
- Migrations appliquées au démarrage par les `entrypoint.sh` (`prisma migrate deploy`), data-service avant l'API.

## Communication

| De → vers | Mécanisme | Garantie | Code |
|---|---|---|---|
| data-service → api | Redis pub/sub `fixture:<id>:events` (`MATCH_STARTED`, `MATCH_FINISHED`, `SCORE_UPDATE`…) | Au plus une fois ; rattrapage des matchs terminés non notés au démarrage de l'API | `fixture.state-machine.ts`, `match-finished.listener.ts` |
| api → data-service | File BullMQ `backfill-single` | Au moins une fois (BullMQ) | `admin-competitions.service.ts` |
| data-service interne | Files BullMQ `sync-daily`, `livescore`, `stale-resolver`, `backfill-single` | Au moins une fois | `data-service/src/worker/` |
| web → api | HTTP interne au réseau Docker, jeton porté par le serveur | Synchrone | `web/src/server/api/` |
| clients → direct | socket.io `/live` et SSE, non authentifiés (scores publics) | Au mieux | `data-service/src/live/` |

Style de coordination : **chorégraphie** (le data-service publie, l'API réagit), sans orchestrateur.

## Structure interne des services

- NestJS en DDD allégé : `application / domain / infrastructure / presentation` par module ; Prisma isolé dans des
  repositories injectés par jeton (règle du projet, `/back-impl`).
- Web : Server Components pour les lectures, Server Actions pour les écritures ([ADR-004](./adr/ADR-004-web-bff-nextjs-sessions-redis.md)).

## Déploiement

Une instance EC2 avec la pile `docker compose` dans `/opt/matchflair` (redis, data-service, api, web, caddy), images
dans ECR. Infrastructure en Terraform (`infra/`). Voir [ADR-005](./adr/ADR-005-production-instance-unique-compose.md).

## Décisions

Voir l'index des [ADR](./adr/README.md).
