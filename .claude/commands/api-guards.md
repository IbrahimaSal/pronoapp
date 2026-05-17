# /api-guards — Auth, Rôles et Guards NestJS

Tu implémentes tout ce qui touche à l'authentification, les rôles, les guards et le bootstrap dans l'API NestJS de PronoApp.

**Scope** : `api/src/modules/auth/`, `api/src/modules/users/`, guards globaux, bootstrap SuperAdmin.

---

## Conventions du projet

### Structure d'un module NestJS

```
api/src/modules/<module>/
  <module>.module.ts
  application/
    use-cases/
      <action>-<entity>.use-case.ts
  domain/
    entities/
      <entity>.entity.ts
    value-objects/
  infrastructure/
    repositories/
      <entity>.repository.ts        ← Prisma isolé ICI uniquement
    <module>.controller.ts
```

**Règle absolue** : Prisma n'est jamais appelé dans les services ou use-cases. Il est isolé dans les repositories.

### Pattern repository (référence)

```typescript
@Injectable()
export class UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { email } });
    return row ? UserMapper.toDomain(row) : null;
  }
}
```

### Pattern guard NestJS

```typescript
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles) return true;
    const { user } = context.switchToHttp().getRequest();
    return requiredRoles.some((role) => user.role === role);
  }
}
```

### Décorateur @Roles()

```typescript
export const ROLES_KEY = 'roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
```

### Bootstrap idempotent

```typescript
@Injectable()
export class SuperAdminBootstrapService implements OnApplicationBootstrap {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly configService: ConfigService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const email = this.configService.get<string>('SUPERADMIN_EMAIL');
    const existing = await this.userRepository.findByEmail(email);
    if (existing) return;
    // créer le compte...
  }
}
```

---

## Migration Prisma — Ajout de rôles

```prisma
enum Role {
  USER
  ADMIN
  SUPERADMIN
}

model User {
  // ... champs existants
  role Role @default(USER)
}
```

Commandes dans l'ordre :
```bash
cd api
pnpm prisma migrate dev --name add-user-roles
pnpm prisma generate
```

**Ne jamais** `prisma db push` — uniquement `migrate dev` en développement.

---

## Implémentation US-001 — Checklist

Avant de commencer, lire le code existant :
- `api/src/modules/auth/` — comprendre le flow JWT existant
- `api/src/modules/users/` — comprendre la structure User actuelle
- `api/src/app.module.ts` — vérifier les imports globaux

Ordre d'implémentation :
1. **Migration Prisma** : ajouter `role` sur `User`
2. **Enum Role** : créer `api/src/common/enums/role.enum.ts`
3. **Décorateur @Roles()** : créer `api/src/common/decorators/roles.decorator.ts`
4. **RolesGuard** : créer `api/src/common/guards/roles.guard.ts`
5. **JWT Strategy** : vérifier que le `role` est encodé dans le payload JWT
6. **SuperAdminBootstrapService** : créer dans `api/src/modules/users/`
7. **Route de test** : `GET /admin/ping` avec `@Roles(Role.SUPERADMIN)` pour valider
8. **Blocage email SuperAdmin** : dans le service de register, rejeter l'email SUPERADMIN
9. **Variables .env** : documenter `SUPERADMIN_EMAIL` et `SUPERADMIN_PASSWORD`

---

## Sécurité — Points de vigilance

- Le rôle **ne doit jamais** être modifiable par l'utilisateur lui-même via un endpoint exposé
- Le SUPERADMIN ne peut pas se rétrograder — guard côté `PATCH /users/me/role`
- Le mot de passe SUPERADMIN doit être hashé (bcrypt) — jamais stocké en clair
- Le JWT payload doit inclure `role` mais **pas** le hash du mot de passe
- La route `GET /admin/ping` est un guard smoke test — la garder en prod pour monitoring

Après l'implémentation, le skill `/security-review` sera invoqué automatiquement par `/implement`.

---

## Validation finale

```bash
# Démarrer l'API
cd api && pnpm start:dev

# Tester le bootstrap (vérifier les logs au démarrage)
# → "SuperAdmin account created" ou "SuperAdmin already exists"

# Tester la connexion SUPERADMIN
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"$SUPERADMIN_EMAIL","password":"$SUPERADMIN_PASSWORD"}'
# → JWT avec role: "SUPERADMIN"

# Tester le guard
curl -H "Authorization: Bearer <jwt>" http://localhost:3000/api/admin/ping
# → 200 OK

# Tester le rejet USER
curl -H "Authorization: Bearer <jwt-user>" http://localhost:3000/api/admin/ping
# → 403 Forbidden
