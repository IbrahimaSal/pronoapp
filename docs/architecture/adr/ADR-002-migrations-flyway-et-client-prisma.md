# ADR-002 — Migrations SQL avec Flyway, accès aux données avec Prisma

- **Statut :** Remplacé par ADR-012
- **Date :** 2025-11-15
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-012, ADR-022

## Contexte

Faits établis : la branche `init-config` (`5c2281d`, « init flyway & prisma config ») ajoute `api/database/flyway.conf`,
`api/database/migrations/V1.0.0__authentication.sql` et un `docker-compose.yml` local. Le README de cette branche
présente Flyway comme prérequis et Prisma pour l'accès aux données (`make prisma-studio`).

Motivations **à confirmer** : migrations écrites en SQL explicite, outil connu (Flyway), Prisma pour le typage ?

## Décision

Le schéma est versionné par des scripts SQL Flyway ; Prisma sert de client typé.

## Conséquences

- **Négatives constatées :** deux sources de vérité du schéma. Quand Prisma Migrate a pris le relais (ADR-012), la
  migration initiale de l'API est restée vide : le schéma `public` venait de Flyway V1 puis de `db push` (BUG-025).
  Une base vierge ne peut toujours pas être construite par les seules migrations Prisma de l'API.
- **Vestiges :** `api/database/` et `scripts/flyway-migrate.sh` (appelé par le `Makefile`) sont encore présents
  (DETTE-007).

## Références

Branche `origin/init-config`, commit `5c2281d` ; BUG-025 § Hors périmètre.
