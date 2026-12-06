# ADR-011 — Fournisseur AllSports pour le football, le basket et le tennis

- **Statut :** Remplacé par ADR-018
- **Date :** 2026-03-10 (`1300e75`)
- **Décideurs :** utilisateur

## Contexte

Le premier data-service (2026-03-09, `06212cb`) combinait SportDevs (WebSocket), AllSports et API-Sports pour quatre
sports (football, basket, tennis, rugby). Le lendemain, il est réécrit sur un seul fournisseur.

## Décision

AllSports API v2 pour trois sports (deux clés : football, basket et tennis), avec un adaptateur par sport qui traduit
les réponses en modèle commun. Le rugby est abandonné (« no AllSports support confirmed »).

Motivation du choix d'AllSports **à confirmer** (couverture multi-sports, données riches : compositions, statistiques,
temps forts ?).

## Conséquences

- Nombreux bugs de correspondance de champs et de statuts (BUG-007 à BUG-014, BUG-016).
- Coût : plans de 12 à 80 USD par mois selon le volume d'appels ; le mode veille (ADR-015) visait à réduire la
  facture (rapport du 2026-05-23).
- Remplacé le 2026-06-23 : « AllSports gratuit 15 jours seulement » (`/sport-expert`, historique des fournisseurs).

## Références

Commits `06212cb`, `1300e75` ; `.claude/commands/sport-data-allsports-archive.md` ; `.claude/commands/sport-expert.md`.
