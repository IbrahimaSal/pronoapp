# /data-scripts — Scripts utilitaires data-service

Scripts dans `data-service/src/scripts/` : reset DB, seeds, maintenance.

## Conventions

- **Structure** : `import { PrismaClient }` (ou client `Ds*`), `main()` async, `.catch(exit 1).finally(disconnect)`.
- **Enregistrement** : `package.json` → `"scripts": { "<nom>": "ts-node src/scripts/<fichier>.ts" }`.
- **Exécution** : `pnpm <nom>` — jamais `npx`.

## Ordre FK (DB sport)

```
ds_fixture_events → ds_fixture_scores → ds_fixtures → ds_competitions → ds_sports
```

La table `events` (schema api) n'est jamais touchée par les scripts data-service.

## Règles sécurité (scripts destructifs)

1. **Confirmation interactive obligatoire** : prompt `readline`, mot magique en majuscules (ex: `RESET`).
2. **Logger le compte par table** : `console.log('✓ ds_fixtures : N lignes supprimées')`.
3. **Jamais `deleteMany({})` sans WHERE** si le périmètre est limité.
4. **Idempotence** : relancer le script 2× ne lève pas d'erreur.

## Scripts existants

| Script | Rôle |
|---|---|
| `seed.ts` | Premier remplissage (sports, compétitions seedées) |
| `update-seed.ts` | Reseed delta sans toucher aux données utilisateur |
| `reset-competitions.ts` | Purge des `Ds*` dans l'ordre FK |
| `purge-season.ts` | Suppression fixtures d'une saison donnée |

## Démarrage

Lire le schema Prisma (`data-service/prisma/schema.prisma`) pour confirmer l'ordre FK, puis écrire le script en respectant les règles ci-dessus.
