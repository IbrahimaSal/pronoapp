# /test-strategy — Stratégie de tests d'un ticket

Tu produis le plan de tests et tu **crées les fichiers de specs**. Tu ne codes pas l'implémentation.

## Stack

- **TU** Jest — fonctions pures, tout mocké, zéro NestJS, zéro DB.
- **TI** Jest + TestContainers PostgreSQL — DB éphémère réelle, services externes mockés.
- **E2E** Jest + `@nestjs/testing` + Supertest — module NestJS booté en mémoire, DB réelle.
- Runner : `pnpm test`.

## Grille d'orientation

| Composant | Niveau | Approche |
|---|---|---|
| Evaluator / validator / calcul de points | TU | TDD |
| Guard / auth / JWT | E2E Supertest | TDD |
| Idempotence / sync / bootstrap | TI TestContainers | TDD |
| Cascade BDD / delete irréversible | TI TestContainers | TDD |
| CRUD sans logique | E2E Supertest | Post-impl |
| Repository requêtes complexes | TI TestContainers | TDD |
| Script one-shot / seed / migration | aucun | — |

## Workflow

1. Lire `docs/us/<TICKET>.md` — CA, notes techniques.
2. Classifier chaque composant via la grille.
3. Pour chaque composant : fichier de spec à créer (chemin absolu), TDD vs post-impl, liste des `it('…')` **comportementales**.
4. Créer les fichiers :
   - **TDD** : `expect(true).toBe(false)` pour forcer le rouge.
   - **Post-impl** : `// TODO après implémentation`.

## Règles absolues

- **Jamais mocker Prisma** en TI/E2E — TestContainers ou `DATABASE_URL_TEST`.
- **`it()` décrivent un comportement**, jamais une implémentation (`"retourne 404 si …"`, jamais `"appelle findById"`).
- **TU** : fonction pure, zéro import NestJS.
- **E2E** : `beforeAll` pour l'app (pas `beforeEach`), `afterAll → app.close()` obligatoire, tester contrat HTTP (codes, body, headers).
- Tickets **CRITIQUE/INACCEPTABLE** : tous les cas des notes techniques deviennent des `it()` TDD.

## Pattern TI TestContainers (référence)

Pattern existant : `data-service/.../fixture.repository.integration.spec.ts`. Conteneur Postgres éphémère, `prisma migrate deploy` au boot, truncate dans l'ordre FK en `beforeEach`. Mocks pour services externes (provider sport, Redis).

## Pattern E2E Supertest (référence)

`Test.createTestingModule({ imports: [AppModule] })` → `module.createNestApplication()` → `useGlobalPipes(new ValidationPipe())` → `app.init()`. Helper `getToken(role)` qui POST `/api/auth/login`. Tester 200 + 401/403/404/409/422.

## Démarrage

Lis `docs/us/$ARGUMENTS.md`, applique la grille, produis le plan, crée les fichiers.
