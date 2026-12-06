# Architecture Decision Records — MatchFlair

Un ADR consigne une décision structurante, durable, transversale ou coûteuse à inverser : son contexte, les options,
le choix et ses conséquences. Pas d'ADR pour un détail d'implémentation local. Le récit d'ensemble est dans
[HISTORY.md](../HISTORY.md).

- **Nommage :** `ADR-NNN-titre-court.md`, numéros chronologiques, jamais réutilisés.
- **Statuts :** `Proposé` → `Accepté` ou `Rejeté` ; plus tard `Déprécié` ou `Remplacé par ADR-NNN`.
- **Acceptation :** par l'utilisateur uniquement. Claude rédige en `Proposé`.
- **Immutabilité :** un ADR accepté n'est pas réécrit. Si la décision change, un nouvel ADR le remplace et les deux
  se citent. Corrections de forme et ajout de références autorisés.
- **ADR rétroactifs (2026-12-06) :**
  - `Accepté (rétroactif)` : la décision et sa motivation ont été écrites à l'époque (ticket, spécification,
    ROADMAP, commit). La source est citée ; l'utilisateur peut la contester.
  - `Proposé (rétroactif)` : la décision est en place mais sa motivation n'est écrite nulle part ; elle est marquée
    « à confirmer » et attend l'utilisateur.
- **Skill :** `/adr`. Instruction préalable d'une décision ouverte : `/decision-archi`.

## Index

| ADR | Titre | Statut | Date |
|---|---|---|---|
| [001](./ADR-001-monorepo-nx-nestjs-react-native.md) | Monorepo NX + pnpm : API NestJS et app React Native | Proposé (rétroactif) | 2025-10-28 |
| [002](./ADR-002-migrations-flyway-et-client-prisma.md) | Migrations SQL avec Flyway, accès aux données avec Prisma | Remplacé par 012 | 2025-11-15 |
| [003](./ADR-003-authentification-jwt-et-oauth-idtoken.md) | Authentification : JWT d'accès et de renouvellement, OAuth par `idToken` | Accepté (rétroactif) | 2025-12 |
| [004](./ADR-004-base-postgresql-neon.md) | Base PostgreSQL managée chez Neon | Accepté (rétroactif) | 2025-12-26 |
| [005](./ADR-005-architecture-en-couches-prisma-en-repositories.md) | Modules en couches, Prisma isolé dans les repositories | Accepté (rétroactif) | 2026-02 |
| [006](./ADR-006-hebergement-aws-ec2-terraform-github-actions.md) | Hébergement AWS EC2, Terraform, GitHub Actions | Accepté (rétroactif), amendé par 025 | 2026-02-08 |
| [007](./ADR-007-distribution-firebase-app-distribution.md) | Distribution aux testeurs par Firebase App Distribution | Remplacé par 026 | 2026-02-11 |
| [008](./ADR-008-data-service-separe-de-l-api.md) | Un data-service séparé de l'API | Proposé (rétroactif) | 2026-03-09 |
| [009](./ADR-009-base-partagee-schema-ds.md) | Base partagée : schéma `ds` possédé par le data-service, lu par l'API | Proposé (rétroactif) | 2026-03-10 |
| [010](./ADR-010-machine-a-etats-et-evenements-redis.md) | Machine à états, événements Redis pub/sub, tâches BullMQ | Proposé (rétroactif) | 2026-03-10 |
| [011](./ADR-011-fournisseur-allsports-multi-sports.md) | Fournisseur AllSports pour football, basket et tennis | Remplacé par 018 | 2026-03-10 |
| [012](./ADR-012-prisma-migrate-et-db-push-au-demarrage.md) | Migrations Prisma, `db push` au démarrage | Remplacé par 022 | 2026-03-20 |
| [013](./ADR-013-roles-superadmin-admin-user.md) | Rôles hiérarchiques SUPERADMIN, ADMIN, USER | Accepté (rétroactif) | 2026-05-17 |
| [014](./ADR-014-tests-d-integration-sur-base-reelle.md) | Tests d'intégration sur base réelle, jamais de Prisma simulé | Accepté (rétroactif) | 2026-05-22 |
| [015](./ADR-015-ordonnanceur-selon-la-presence.md) | Ordonnanceur selon la présence des joueurs | Déprécié (2026-06-30) | 2026-05-23 |
| [016](./ADR-016-moteur-de-points-configurable.md) | Moteur de points configurable : règles en base, pipeline ordonné | Accepté (rétroactif) | 2026-05-25 |
| [017](./ADR-017-details-de-match-en-jsonb.md) | Détails d'un match en JSONB | Déprécié (2026-06-24) | 2026-05-27 |
| [018](./ADR-018-football-data-org-football-seul.md) | football-data.org gratuit, football seul, adaptateur | Accepté (rétroactif) | 2026-06-23 |
| [019](./ADR-019-cotes-the-odds-api-a-l-ingestion.md) | Cotes par The Odds API, appariées à l'ingestion | Accepté (rétroactif) | 2026-06-24 |
| [020](./ADR-020-points-provisoires-en-direct.md) | Points provisoires calculés et persistés pendant le match | Accepté (rétroactif) | 2026-06-26 |
| [021](./ADR-021-data-service-connexion-directe-neon.md) | Le data-service se connecte à Neon sans le pooler | Accepté (rétroactif) | 2026-07-02 |
| [022](./ADR-022-migrations-versionnees-au-demarrage.md) | Migrations versionnées au démarrage, data-service avant l'API | Accepté (rétroactif) | 2026-12-01 |
| [023](./ADR-023-une-competition-par-saison-et-bascule-automatique.md) | Une compétition par saison, bascule automatique | Accepté (rétroactif) | 2026-12-01 |
| [024](./ADR-024-email-verifie-par-code.md) | Email vérifié par code avant activation | Accepté (rétroactif) | 2026-12-01 |
| [025](./ADR-025-pile-compose-caddy-https.md) | Pile docker compose derrière Caddy en HTTPS, instance unique | Accepté (rétroactif) | 2026-12-03 |
| [026](./ADR-026-distribution-google-play-aab.md) | Distribution Android par Google Play (AAB signé) | Accepté (rétroactif) | 2026-12-03 |
| [027](./ADR-027-web-bff-nextjs-sessions-redis.md) | Web en Next.js BFF, sessions Redis | Accepté | 2026-12-04 |
| [028](./ADR-028-libs-partagees-web-et-mobile.md) | Types, i18n et formats partagés web et mobile | Accepté (rétroactif) | 2026-12-04 |
| [029](./ADR-029-vitest-comme-outil-de-test-cible.md) | Vitest comme outil de test cible | Accepté (rétroactif) | 2026-12-04 |
| [030](./ADR-030-routage-des-modeles-des-sous-agents.md) | Routage des modèles des sous-agents, revu à chaque sprint | Accepté | 2026-12-06 |
| [031](./ADR-031-assistant-joueur-client-de-l-api.md) | Assistant joueur : composant client de l'API, jeton délégué en lecture seule | Proposé | 2026-12-06 |

**À confirmer par l'utilisateur :** ADR-001, 008, 009, 010 (motivations) ; les passages « à confirmer » des ADR-002,
003, 005, 011, 015, 016 et 025.
