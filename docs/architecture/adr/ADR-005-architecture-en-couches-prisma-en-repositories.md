# ADR-005 — Modules en couches, Prisma isolé dans les repositories

- **Statut :** Accepté (rétroactif — règle de l'utilisateur, écrite dans `docs/specs-techniques-api.md` § 1 et `/back-impl`)
- **Date :** février 2026 (`a5f407b`, « api pronostic », 133 fichiers)
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-014 (tests sur base réelle)

## Contexte

L'API grossit (auth, utilisateurs, ligues, pronostics, points, badges). Il faut une structure qui sépare le métier de
l'accès aux données.

## Décision

Chaque module NestJS suit quatre couches : `presentation` (contrôleurs, DTO), `application` (services, cas
d'utilisation), `domain` (entités, contrats de repository avec jetons d'injection), `infrastructure` (repositories
Prisma). **Prisma n'est jamais appelé dans un service**, seulement dans un repository. Même structure dans le
data-service (`worker/repositories/`).

## Options (reconstitution)

| Option | Raison de l'écart (à confirmer) |
|---|---|
| Services NestJS appelant Prisma directement | Couplage du métier à l'ORM, tests unitaires difficiles |
| Architecture hexagonale complète | Plus de cérémonie pour un développeur seul |

## Conséquences

- **Positives :** services testables en unitaire en simulant les repositories ; changement d'ORM localisé.
- **Négatives :** plus de fichiers par fonctionnalité ; la règle n'est vérifiée par aucun outil.
- **Écart constaté :** `api/src/modules/events/application/match-finished.listener.ts` appelle `this.prisma`
  directement (registre de dette, éléments à investiguer).

## Vérification (fitness functions)

À créer : règle de lint qui interdit l'import de `PrismaService` hors des dossiers `infrastructure/` et
`repositories/`.

## Références

`docs/specs-techniques-api.md` § 1, `.claude/commands/back-impl.md`, mémoire « isolation-persistence-prisma ».
