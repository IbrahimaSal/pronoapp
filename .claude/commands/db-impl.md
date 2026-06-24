# /db-impl — Couche persistance

Invoqué par `/implement` en **Phase 2** avant tout code applicatif.

## Périmètre
- `api/prisma/schema.prisma` (client `@prisma/client`)
- `data-service/prisma/schema.prisma` (client `@prisma/client-ds`, modèles `Ds*`)
- Une seule DB Neon, deux clients logiques.

## Règles

1. **Aucun Prisma direct dans un service.** Toujours via un repository qui implémente un contrat (Symbol token). Voir squelette dans `back-impl`.
2. **Migrations** : `pnpm prisma migrate dev --name <explicite>` en local, `migrate deploy` en CI/prod. Jamais `db push`.
3. **Une migration = un changement logique.**
4. **Drift** : jamais `migrate reset` en prod. Résoudre via `migrate resolve --applied <id>` ou migration corrective `--create-only`.
5. **Client** : `pnpm prisma generate` après tout changement. Côté data-service : import `@prisma/client-ds`.

## Conventions

| Élément | Règle |
|---|---|
| Modèle Prisma | PascalCase, table `@@map("snake_case")` |
| Colonne | camelCase Prisma, `@map("snake_case")` SQL |
| `id` | `String @id @default(cuid())` — jamais autoincrement |
| Horodatages | `created_at @default(now())`, `updated_at @updatedAt` |
| Dates | `DateTime @db.Timestamptz` |
| `external_id` | unique scoped (`sport_id`, `external_id`), jamais global |
| `season_end` | `T23:59:59Z` (jamais `T00:00:00Z`) |
| Comparaison date SQL | `::date < CURRENT_DATE` (jamais `< NOW()`) |
| Modèles data-service | préfixe `Ds*` |

## Cas — supervision humaine requise

- **Cascade delete** : lister manuellement les FK avant d'ajouter `onDelete: Cascade`.
- **Migration sur table massive** : `ADD COLUMN NULL` → backfill séparé → `SET NOT NULL`.
- **Suppression colonne en prod** : 2 PR (retirer les lectures, puis supprimer).

## Sortie de phase (Gate 1)

- Diff de schéma avant/après visible.
- Nom de migration explicite.
- `prisma migrate status` propre.
- Repositories (contrat + impl) en place pour tout nouveau modèle.
- Aucun code applicatif écrit à ce stade.
