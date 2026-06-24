# /api-guards — Auth, rôles, guards NestJS

Couvre tout ce qui touche l'authentification, les rôles, les guards et le bootstrap admin dans `api/`.

Scope : `api/src/modules/auth/`, `api/src/modules/users/`, `api/src/common/{guards,decorators}/`, guards globaux.

## Règles

1. **Rôles** : `USER`, `ADMIN`, `SUPERADMIN` (enum Prisma).
2. **JWT global par défaut**. `@Public()` explicite pour un endpoint ouvert.
3. **`@Roles(...)` + `RolesGuard`** pour restreindre.
4. **Le rôle n'est jamais modifiable** via un endpoint exposé par l'utilisateur lui-même.
5. **SUPERADMIN ne peut pas se rétrograder** (guard sur `PATCH /users/me/role`).
6. **Hash bcrypt** côté serveur. JWT payload : `{ sub, email, role }`, jamais le hash.
7. **Email SUPERADMIN bloqué au register** — exception métier explicite.
8. **Bootstrap idempotent** dans un `OnApplicationBootstrap` : crée l'admin via `SUPERADMIN_EMAIL` + `SUPERADMIN_PASSWORD` (`.env`) si absent.
9. **Repository pattern** (cf. `/db-impl`) — Prisma ne vit pas dans le service auth.

## Pattern guard

```typescript
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}
  canActivate(ctx: ExecutionContext) {
    const required = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [ctx.getHandler(), ctx.getClass()]);
    if (!required) return true;
    const { user } = ctx.switchToHttp().getRequest();
    return required.some(r => user.role === r);
  }
}
```

Décorateur : `export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);`

## Smoke test

- `GET /api/admin/ping` (protégé `@Roles(SUPERADMIN)`) — garder en prod pour monitoring guards.
- Curl 401 sans token, 403 avec token USER, 200 avec token SUPERADMIN.

## Suite

Après implémentation, `/implement` enchaîne automatiquement sur `/security-review`.
