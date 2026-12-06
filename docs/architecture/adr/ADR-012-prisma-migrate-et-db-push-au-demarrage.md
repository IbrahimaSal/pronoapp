# ADR-012 — Migrations Prisma, schéma aligné par `db push` au démarrage des conteneurs

- **Statut :** Remplacé par ADR-022
- **Date :** 2026-03-20 (première migration Prisma de l'API, `84b87a1`) ; `db push` au démarrage le 2026-06-30 (`6fe58c4`)
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-002, ADR-009

## Contexte

Faits établis : Prisma Migrate prend le relais de Flyway (ADR-002) avec `20260320003558_init_db_structure`. Pour le
premier déploiement du data-service (juin 2026), l'entrypoint exécute `prisma db push --accept-data-loss`, d'abord
par le pooler Neon puis par la connexion directe (ADR-021).

## Décision

Au démarrage, chaque conteneur aligne la base sur son schéma Prisma (`db push`), quitte à supprimer ce qui diffère.

## Conséquences constatées

- `db push` n'a pas d'historique et `--accept-data-loss` autorise les suppressions ; deux schémas Prisma partagent
  `ds` : la table `ds_sync_logs` a été supprimée (BUG-025).
- La base Neon a été construite sans historique de migrations : il a fallu une baseline avant de passer à
  `migrate deploy` (US-088).
- Remplacée le 2026-12-01 par ADR-022.

## Références

Commits `84b87a1`, `6fe58c4`, `9649a9e` ; BUG-025 ; US-088.
