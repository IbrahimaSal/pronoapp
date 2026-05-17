# /data-scripts — Scripts data-service (reset, seed, utilitaires)

Tu implémentes les scripts utilitaires du data-service : reset de BDD, seeding, outils de maintenance.

**Scope** : `data-service/scripts/`

---

## Conventions du projet

### Structure d'un script data-service

```typescript
// data-service/scripts/<nom>.ts
import { PrismaClient } from '@prisma/client';
import * as readline from 'readline';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  // 1. Confirmation interactive si destructif
  // 2. Logique principale avec logs
  // 3. Résumé final
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

### Pattern confirmation interactive

```typescript
async function confirm(message: string): Promise<boolean> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    rl.question(`${message} (saisir "RESET" pour confirmer) : `, (answer) => {
      rl.close();
      resolve(answer === 'RESET');
    });
  });
}
```

### Pattern logging avec compteurs

```typescript
let deleted = 0;
const result = await prisma.dsFixture.deleteMany({});
deleted = result.count;
console.log(`✓ ds_fixtures    : ${deleted} lignes supprimées`);
```

### Enregistrement dans package.json

```json
{
  "scripts": {
    "reset:competitions": "ts-node scripts/reset-competitions.ts"
  }
}
```

---

## Ordre de suppression — Respect des FK

Pour purger les compétitions sans violer les contraintes de clés étrangères :

```
ds_fixture_events → ds_fixtures → ds_competitions → ds_sports
```

Ne jamais supprimer dans l'ordre inverse — cela lève une contrainte FK.

La table `events` (api, schéma principal) **n'est pas touchée** — les events déjà créés depuis les fixtures restent en BDD.

---

## Implémentation US-005 — Checklist

Avant de commencer, vérifier :
- Schéma Prisma du data-service : identifier les relations entre `DsSport`, `DsCompetition`, `DsFixture`, `DsFixtureEvent`
- Vérifier si un script de reset existe déjà pour éviter les doublons

Ordre d'implémentation :
1. Lire `data-service/prisma/schema.prisma` pour confirmer l'ordre FK
2. Créer `data-service/scripts/reset-competitions.ts`
3. Ajouter `reset:competitions` dans `data-service/package.json` sous `scripts`
4. Tester : exécuter le script, vérifier que `events` (api) n'est pas affecté

---

## Sécurité des scripts destructifs

- **Toujours** demander une confirmation interactive avant toute suppression (`RESET` en majuscules)
- **Toujours** logger le nombre de lignes affectées par table
- **Jamais** de `deleteMany({})` sans WHERE si le périmètre est limité
- Tester l'idempotence : relancer le script deux fois ne doit pas lever d'erreur

---

## Validation finale

```bash
# Exécuter le script
cd data-service && pnpm run reset:competitions

# Vérifier que les tables ds_* sont vides
# (via prisma studio ou requête directe)

# Vérifier que la table events (api) est intacte
cd api && pnpm prisma studio
# → Ouvrir la table events, vérifier que les lignes sont toujours là
```
