# Architecture Decision Records — MatchFlair

Un ADR consigne une décision structurante, durable, transversale ou coûteuse à inverser : son contexte, les options,
le choix et ses conséquences. Pas d'ADR pour un détail d'implémentation local.

- **Nommage :** `ADR-NNN-titre-court.md`, numéros jamais réutilisés.
- **Statuts :** `Proposé` → `Accepté` ou `Rejeté` ; plus tard `Déprécié` ou `Remplacé par ADR-NNN`.
- **Acceptation :** par l'utilisateur uniquement. Claude rédige en `Proposé`.
- **Immutabilité :** un ADR accepté n'est pas réécrit. Si la décision change, un nouvel ADR le remplace et les deux
  se citent. Corrections de forme et ajout de références autorisés.
- **ADR rétroactif :** décision déjà en place, reconstituée depuis le code. Les motivations non documentées sont
  marquées « à confirmer » tant que l'utilisateur ne les a pas données.
- **Skill :** `/adr`. Instruction préalable d'une décision ouverte : `/decision-archi`.

## Index

| ADR | Titre | Statut | Date |
|---|---|---|---|
| [ADR-001](./ADR-001-api-et-data-service-separes.md) | API et data-service déployés séparément | Proposé (rétroactif) | 2026-12-06 |
| [ADR-002](./ADR-002-base-partagee-schema-ds.md) | Base partagée : schéma `ds` possédé par le data-service, lu par l'API | Proposé (rétroactif) | 2026-12-06 |
| [ADR-003](./ADR-003-evenements-match-redis-pubsub.md) | Événements de match par Redis pub/sub, rattrapage au démarrage | Proposé (rétroactif) | 2026-12-06 |
| [ADR-004](./ADR-004-web-bff-nextjs-sessions-redis.md) | Web en Next.js BFF, sessions Redis derrière un cookie opaque | Accepté | 2026-12-04 |
| [ADR-005](./ADR-005-production-instance-unique-compose.md) | Production sur une instance EC2 unique avec docker compose | Proposé (rétroactif) | 2026-12-06 |
