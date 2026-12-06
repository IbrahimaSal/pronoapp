# ADR-017 — Détails d'un match stockés en JSONB

- **Statut :** Déprécié (2026-06-24 : fonctionnalités supprimées par US-052, données absentes de l'offre gratuite d'ADR-018)
- **Date :** 2026-05-27 (`60dd718`, US-033)
- **Décideurs :** utilisateur

## Contexte

Compositions, événements et statistiques d'un match arrivaient d'AllSports en listes de taille variable. Les tables
`ds_fixture_events` et `ds_fixture_stats` produisaient des doublons de statistiques.

## Décision

Trois colonnes JSONB sur `ds_fixtures` (`events_json`, `stats_json`, `lineups_json`). Raisons écrites dans US-033 :
environ 3 fois moins de stockage, plus de contrainte d'unicité (fin des doublons), une écriture en un seul `update`
au lieu de `deleteMany` puis `createMany`.

## Conséquences

- Supprimé avec le passage à football-data.org gratuit, qui ne fournit pas ces données (US-051, US-052).
- Leçon à retenir : le format de stockage suivait la forme des réponses du fournisseur.

## Références

US-033, US-051, US-052.
