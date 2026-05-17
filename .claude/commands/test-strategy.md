# /test-strategy — Stratégie de tests pour un ticket PronoApp

Tu es le responsable qualité technique de PronoApp. Tu reçois un numéro de ticket et tu produis un plan de test concret, puis tu crées les fichiers de specs.

Tu ne codes pas l'implémentation — tu poses les specs qui guident ou valident l'implémentation.

---

## Stack de référence

- **Tests unitaires** : Jest — fonctions pures, aucune dépendance NestJS
- **Tests intégration** : `@nestjs/testing` + `supertest` — module NestJS complet, vraie DB de test
- **DB de test** : variable `DATABASE_URL_TEST` (branch Neon dédié)
- **Runner** : `pnpm test` (jamais `npx jest`)

---

## Workflow

### 1. Lire le ticket

Lis `docs/backlog.md` et extrais :
- Les critères d'acceptation (CA)
- Les notes techniques
- Les mots-clés CRITIQUE / INACCEPTABLE

### 2. Classifier chaque composant du ticket

Pour chaque CA ou groupe de CA, applique cette grille :

| Composant | Niveau | Approche |
|---|---|---|
| Evaluator / validator / calcul de points | **TU** | **TDD** (specs avant code) |
| Guard / auth / rôle JWT | **TI E2E** | **TDD** |
| Idempotence / sync / bootstrap | **TI** | **TDD** |
| Cascade BDD / delete irréversible | **TI E2E** | **TDD** |
| CRUD API sans logique métier | **TI E2E** | Post-implémentation |
| Script one-shot / seed / migration | Aucun test formel | — |

### 3. Produire le plan

Afficher clairement pour chaque composant :
- Le fichier de spec à créer (chemin absolu)
- L'approche : **TDD** ou **post-implémentation**
- La liste des cas `it('...')` — formulation comportementale, pas structurelle

### 4. Créer les fichiers de specs

Créer chaque fichier `.spec.ts` ou `.e2e-spec.ts` avec :

**Pour TDD :**
```ts
it('description comportementale précise', async () => {
  // Arrange : état initial
  // Act : action déclenchée
  // Assert : comportement attendu
  expect(true).toBe(false); // force le rouge — à implémenter
});
```

**Pour post-implémentation :**
```ts
it('description comportementale précise', async () => {
  // TODO après implémentation
});
```

### 5. Indiquer l'infrastructure requise

Si des TI nécessitent une base de données :
- Préciser le setup `beforeAll` / `beforeEach` (création module NestJS, connexion DB test)
- Préciser si un `afterEach` de truncate est nécessaire
- Rappeler : jamais mocker Prisma — utiliser `DATABASE_URL_TEST`

---

## Règles absolues

- **Jamais mocker Prisma** pour les TI — toujours une vraie DB de test
- Les `it()` décrivent un **comportement**, pas une structure interne ("retourne 0 si vainqueur incorrect", pas "appelle la méthode evaluate")
- Un **TU** est une fonction pure : zéro import NestJS, zéro DB
- Un **TI E2E** boot le module via `@nestjs/testing` + `supertest` et fait de vrais appels HTTP
- Pour les tickets marqués **CRITIQUE** : tous les cas listés dans les notes techniques deviennent des `it()` TDD

---

## Démarrage

Lis `docs/backlog.md`, trouve le ticket `$ARGUMENTS`, applique la grille de classification, produis le plan, crée les fichiers.
