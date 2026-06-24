# /back-impl — Couche backend NestJS

Invoqué par `/implement` en **Phase 4**, après DB et Contrat.
Couvre `api/` (port 3000) et `data-service/` (port 3001).
Auth/guards/rôles → `/api-guards`.

## Structure obligatoire (DDD-lite)

```
modules/<feature>/
├── application/        services, use-cases
├── domain/
│   ├── entities/       entités pures
│   └── contracts/      interfaces + Symbol tokens
├── infrastructure/     *.prisma.repository.ts
├── presentation/
│   ├── *.controller.ts
│   └── dto/            *.request.dto.ts, *.response.dto.ts
└── <feature>.module.ts
```

## Règles

1. **Aucun Prisma dans un service** — repository injecté par token Symbol.
2. **Aucune logique métier dans un controller** — validation + appel service + retour.
3. **DTO obligatoire entrée + sortie** — jamais d'entité Prisma exposée.
4. **Swagger sur tout endpoint** — `@ApiTags`, `@ApiOperation`, `@ApiResponse`.
5. **`@Public()` explicite** pour tout endpoint non authentifié (JWT global par défaut).
6. **Alias TS** — pas de `../../../`.
7. **ValidationPipe global** actif (`whitelist + forbidNonWhitelisted + transform`) — ne pas désactiver.

## Pattern repository

```typescript
// contracts
export const X_REPO = Symbol('X_REPO');
export interface XRepoContract { findById(id: string): Promise<X | null>; }

// infrastructure
@Injectable()
export class XPrismaRepo implements XRepoContract {
  constructor(private prisma: PrismaService) {}
  findById(id: string) { return this.prisma.x.findUnique({ where: { id } }); }
}

// module
providers: [{ provide: X_REPO, useClass: XPrismaRepo }],
exports: [X_REPO],
```

## Conventions réponse

- `4xx` → exceptions Nest (`BadRequestException`, `NotFoundException`, etc.). Jamais `throw new Error()`.
- Mapper erreurs Prisma (`P2002`, `P2025`) vers exceptions HTTP métier.
- Dates : ISO 8601 UTC.
- Pas d'enveloppe `{ data, meta }` artificielle. Pagination explicite : `{ items, total, page }`.

## Pièges

- **Endpoints bulk `?ids=`** : plafond 100 côté API, batching 50 côté mobile (voir `/mobile-impl`).
- **`$queryRaw`** : pas de conversion auto, aliaser snake_case → `"camelCase"` explicitement.
- **`GROUP BY` non-PK** : toute colonne SELECT/CASE doit être agrégée ou dans GROUP BY. Préférer `GROUP BY <pk>`.

## Tests

- Service : unitaire, mocker les repositories.
- Controller / use-case : intégration Supertest + DB réelle (jamais mock Prisma — règle projet).
- Si ticket CRITIQUE/INACCEPTABLE ou scoring/evaluators → invoquer `/test-strategy` au préalable.

## Sortie de phase

- Modules structurés (`application/domain/infrastructure/presentation`).
- DTOs + validation actifs, Swagger à jour.
- Endpoints validés au `curl` avec données réalistes.
- Tests unitaires service passants.
- Aucun code mobile écrit à ce stade.
