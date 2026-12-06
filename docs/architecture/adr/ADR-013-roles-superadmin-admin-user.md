# ADR-013 — Rôles hiérarchiques SUPERADMIN, ADMIN, USER

- **Statut :** Accepté (rétroactif — documenté dans `docs/specs-admin-roles.md`, 2026-05-16)
- **Date :** 2026-05-17 (`ad8659b`, US-001)
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-016 (le créateur d'une ligue règle son barème)

## Contexte

Il faut administrer les compétitions suivies et les utilisateurs depuis l'app, sans console externe.

## Décision

Trois rôles hiérarchiques et non cumulatifs, stockés dans `users.role` :
- `SUPERADMIN` : unique, créé au démarrage depuis le `.env` ; gère compétitions, barème global et badges ;
- `ADMIN` : promu par le SUPERADMIN ; gère les profils utilisateurs ;
- `USER` : inscription libre.
Contrôle par des guards NestJS (`/api-guards`). Les droits dans une ligue (créateur) sont distincts des rôles globaux.

## Conséquences

- **Positives :** administration entièrement dans l'app mobile (puis web).
- **Négatives :** le data-service a ses propres routes d'administration, hors de ce modèle et sans authentification
  (DETTE-003, US-091) ; un changement de rôle n'agit qu'à l'expiration du jeton d'accès (2 h, ADR-003).

## Références

`docs/specs-admin-roles.md`, US-001, US-004, `.claude/commands/api-guards.md`.
