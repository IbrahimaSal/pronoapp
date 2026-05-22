# /test-strategy — Stratégie de tests pour un ticket PronoApp

Tu es le responsable qualité technique de PronoApp. Tu reçois un numéro de ticket et tu produis un plan de test concret, puis tu crées les fichiers de specs.

Tu ne codes pas l'implémentation — tu poses les specs qui guident ou valident l'implémentation.

---

## Stack de référence

- **Tests unitaires (TU)** : Jest — fonctions pures, tout mocké, zéro NestJS, zéro DB
- **Tests intégration (TI)** : Jest + TestContainers PostgreSQL — vraie DB éphémère, services mocqués si externes (AllSports, Redis)
- **Tests E2E** : Jest + `@nestjs/testing` + Supertest — module NestJS complet booté en mémoire, vraie DB TestContainers ou `DATABASE_URL_TEST`
- **Runner** : `pnpm test` (jamais `npx jest`)

---

## Quand utiliser quoi

| Composant | Niveau | Approche |
|---|---|---|
| Evaluator / validator / calcul de points | **TU** | TDD |
| Guard / auth / rôle JWT | **E2E Supertest** | TDD |
| Idempotence / sync / bootstrap | **TI TestContainers** | TDD |
| Cascade BDD / delete irréversible | **TI TestContainers** | TDD |
| Endpoint CRUD sans logique métier | **E2E Supertest** | Post-implémentation |
| Repository (requêtes Prisma complexes) | **TI TestContainers** | TDD |
| Script one-shot / seed / migration | Aucun test formel | — |

---

## Workflow

### 1. Lire le ticket
Lis `docs/us/<TICKET>.md` et extrais :
- Les critères d'acceptation (CA)
- Les notes techniques
- La stratégie de test si déjà documentée dans le ticket

### 2. Classifier chaque composant — appliquer la grille ci-dessus

### 3. Produire le plan
Pour chaque composant :
- Fichier de spec à créer (chemin absolu)
- Approche : **TDD** ou **post-implémentation**
- Liste des `it('...')` — formulation comportementale, jamais structurelle

### 4. Créer les fichiers de specs

**TDD :**
```ts
it('description comportementale précise', async () => {
  // Arrange
  // Act
  // Assert
  expect(true).toBe(false); // force le rouge
});
```

**Post-implémentation :**
```ts
it('description comportementale précise', async () => {
  // TODO après implémentation
});
```

---

## Patterns de référence

### TI — TestContainers (DB éphémère)

Utiliser pour : repositories, services avec logique DB, idempotence, bootstrap.  
Pattern existant dans le projet : `fixture.repository.integration.spec.ts`.

```ts
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { execSync } from 'child_process';
import * as path from 'path';

const PRISMA_SCHEMA = path.resolve(__dirname, '../../../prisma/schema.prisma');

let container: StartedPostgreSqlContainer;
let prisma: PrismaService;

beforeAll(async () => {
  container = await new PostgreSqlContainer('postgres:16-alpine')
    .withDatabase('pronoapp_test')
    .start();

  // Créer le schéma ds puis déployer les migrations Prisma
  await container.exec(['psql', '-U', container.getUsername(), '-d', container.getDatabase(),
    '-c', 'CREATE SCHEMA IF NOT EXISTS ds']);
  execSync(`pnpm prisma migrate deploy --schema=${PRISMA_SCHEMA}`, {
    env: { ...process.env, DATABASE_URL: container.getConnectionUri() },
    stdio: 'pipe',
  });

  prisma = new PrismaService({ datasources: { db: { url: container.getConnectionUri() } } });
  await prisma.$connect();
}, 60_000);

afterAll(async () => {
  await prisma.$disconnect();
  await container.stop();
});

beforeEach(async () => {
  // Truncate dans l'ordre FK
  await prisma.$executeRawUnsafe('TRUNCATE ds.ds_fixtures CASCADE');
  await prisma.$executeRawUnsafe('TRUNCATE ds.ds_competitions CASCADE');
  await prisma.$executeRawUnsafe('TRUNCATE ds.ds_sports CASCADE');
});
```

Services externes (AllSports, Redis) : toujours mockés dans les TI.
```ts
const allSports = { getFixtures: jest.fn(), getFixturesByLeague: jest.fn() };
const redis = { get: jest.fn(), set: jest.fn(), del: jest.fn(), decr: jest.fn() };
```

---

### E2E Supertest — endpoints NestJS

Utiliser pour : guards, pipes de validation, codes HTTP, middleware auth, contrat de l'API.  
Supertest envoie de vraies requêtes HTTP en mémoire (pas de port réseau) — teste tout ce que Jest seul ne traverse pas (guards, interceptors, pipes).

```ts
import * as supertest from 'supertest';
import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';

let app: INestApplication;

beforeAll(async () => {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  app = module.createNestApplication();
  app.useGlobalPipes(new ValidationPipe()); // reproduire la config réelle
  await app.init();
}, 30_000);

afterAll(async () => {
  await app.close(); // libère les connexions Prisma
});

// Helper auth
async function getToken(role = 'USER'): Promise<string> {
  const res = await supertest(app.getHttpServer())
    .post('/api/auth/login')
    .send({ email: `${role.toLowerCase()}@test.com`, password: 'password' });
  return res.body.access_token;
}
```

**Règles Supertest :**
- `beforeAll` pour l'app — jamais `beforeEach` (trop lent)
- `afterAll` → `app.close()` obligatoire (libère les connexions)
- Toujours tester les cas d'erreur autant que le happy path (401, 403, 404, 409, 422)
- Tester le **contrat HTTP** (code, body, headers) — jamais l'implémentation interne

```ts
// ✅ Tester le contrat
it('401 sans token', async () => {
  await supertest(app.getHttpServer()).get('/api/admin').expect(401);
});

it('200 avec token SUPERADMIN', async () => {
  const token = await getToken('SUPERADMIN');
  await supertest(app.getHttpServer())
    .get('/api/admin')
    .set('Authorization', `Bearer ${token}`)
    .expect(200);
});

// ❌ Jamais tester l'implémentation
it('appelle prisma.user.findUnique', () => { ... }); // non
```

---

## Règles absolues

- **Jamais mocker Prisma** dans les TI ou E2E — utiliser TestContainers ou `DATABASE_URL_TEST`
- **Les `it()` décrivent un comportement** : "retourne 404 si compétition inexistante", jamais "appelle findById"
- **TU = fonction pure** : zéro import NestJS, zéro DB, tout mocké
- **TI TestContainers** : DB réelle éphémère, services externes mockés
- **E2E Supertest** : module NestJS complet, DB réelle, HTTP en mémoire
- **Tickets CRITIQUE** : tous les cas des notes techniques deviennent des `it()` TDD

---

## Démarrage

Lis `docs/us/$ARGUMENTS.md`, applique la grille, produis le plan, crée les fichiers.
