# ADR-014 — Tests d'intégration sur une vraie base PostgreSQL, jamais de Prisma simulé

- **Statut :** Accepté (rétroactif — règle écrite dans `docs/test-strategy.md` et `/test-strategy`)
- **Date :** 2026-05-22 (`4a70502`, `0582eb1` : suite d'intégration du data-service, 39/39)
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-005, ADR-029

## Contexte

Les bugs de synchronisation (rattrapage, watermark, matchs « zombies ») venaient de requêtes et d'états de base, pas
de logique pure. Des tests avec Prisma simulé n'auraient rien vu.

## Décision

- Unitaire : fonctions pures et services avec repositories simulés.
- Intégration : PostgreSQL éphémère (TestContainers), migrations appliquées, services externes (fournisseur, Redis)
  simulés. **Prisma n'est jamais simulé** en intégration ou en E2E.
- E2E API : application NestJS démarrée en mémoire, Supertest, base réelle.
- Grille d'orientation par composant (`/test-strategy`) : TDD pour points, guards, idempotence, cascades.

## Conséquences

- **Positives :** les tests d'intégration ont trouvé des défauts réels (BUG-034 : six tests sur la mise à jour des
  horaires et le rattrapage).
- **Négatives :** Docker requis ; un test d'intégration historique vide la base locale de développement
  (`fixture.repository.integration.spec.ts`) ; la CI ne lance aucun test (`ci.yml` : lint et build).
- **Suite (décembre 2026) :** tests d'acceptation indépendants du code (`/tests-acceptation`), E2E web et mobile
  planifiés (US-114 à US-116).

## Références

`docs/test-strategy.md`, `.claude/commands/test-strategy.md`, US-031, US-112.
