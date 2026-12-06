# ADR-022 — Migrations versionnées appliquées au démarrage, data-service avant l'API

- **Statut :** Accepté (rétroactif — documenté dans BUG-025)
- **Date :** 2026-12-01 (`7e65022`)
- **Décideurs :** utilisateur
- **Décisions liées :** remplace ADR-012 ; ADR-009

## Contexte

`db push --accept-data-loss` au démarrage avait supprimé `ds_sync_logs` (BUG-025). La production allait être
reconstruite sur le nouveau compte AWS.

## Décision

- Les entrypoints exécutent `prisma migrate deploy` : seules les migrations versionnées s'appliquent ; en cas d'échec,
  le conteneur ne démarre pas.
- Ordre imposé : le data-service (propriétaire de `ds`) migre avant l'API.
- Baseline unique de chaque base existante (`prisma migrate resolve --applied`), faite sur Neon le 2026-12-02 avec une
  branche de secours (US-088).

## Conséquences

- **Positives :** plus de suppression silencieuse ; migrations relues et versionnées.
- **Négatives :** l'ordre de mise en production devient une contrainte (ADR-009) ; la migration initiale de l'API
  reste vide (ADR-002) : une base vierge ne peut pas être construite par les seules migrations de l'API (DETTE-007).

## Références

BUG-025, US-088, `api/entrypoint.sh`, `data-service/entrypoint.sh`.
