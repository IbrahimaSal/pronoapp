# ADR-021 — Le data-service se connecte à Neon sans le pooler

- **Statut :** Accepté (rétroactif — documenté dans les commits `9649a9e` et `d528780`)
- **Date :** 2026-07-02
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-004, ADR-012

## Contexte

Diagnostic écrit dans `d528780` : le pooler Neon (PgBouncer) masquait l'absence d'une colonne, si bien que `db push`
répondait « déjà synchronisé » à tort. `9649a9e` : « le pooler ne persiste pas les DDL de façon fiable ».

## Décision

Le data-service utilise la connexion directe (`DIRECT_URL`, sans `-pooler`) pour les migrations **et** à l'exécution :
« worker sans haute concurrence, pas besoin de pooler » (commentaire dans `data-service/prisma/schema.prisma`).
L'API, elle, n'a qu'une URL (`DATABASE_URL`, pas de `directUrl` dans son schéma Prisma).

## Conséquences

- **Positives :** migrations fiables.
- **Négatives :** le shell local exporte `DIRECT_URL` vers la production ; une migration locale peut donc viser la
  production si on ne neutralise pas la variable (incident évité le 2026-12-05).
- **Diagnostic non vérifié :** `a11e01a` attribue la perte d'une colonne à la mise en veille de Neon ; cette cause
  n'a pas été confirmée.

## Références

Commits `9649a9e`, `d528780`, `a11e01a` ; `data-service/entrypoint.sh`.
