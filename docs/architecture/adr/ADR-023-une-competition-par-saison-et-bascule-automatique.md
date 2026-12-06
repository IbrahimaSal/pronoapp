# ADR-023 — Une compétition par saison, nouvelle saison créée automatiquement

- **Statut :** Accepté (rétroactif — décisions utilisateur écrites dans US-053 et US-078)
- **Date :** 2026-06-24 (modèle par saison) ; 2026-12-01 (bascule automatique, `b85ba2f`)
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-018

## Contexte

Règle métier fondamentale : on ne pronostique que la saison courante. Constaté le 2026-12-01 : la Liga n'avait que la
saison N-1, la saison N n'ayant jamais été ajoutée par l'admin.

## Décision

- Une ligne `DsCompetition` par compétition **et par saison** (`season_year`, unicité
  `(sport_id, external_id, season_year)`).
- Un job quotidien du data-service interroge le fournisseur pour chaque compétition suivie et crée la nouvelle saison
  dès qu'elle apparaît (idempotent, réglages repris de la saison précédente). Une saison remplacée n'est plus
  affichée (US-077).

## Options écartées (US-078)

- Ajout manuel par l'admin : oubli constaté.
- Bascule à la date de fin de saison : le fournisseur publie la suivante avant ou après selon la compétition.

## Conséquences

- **Positives :** plus d'oubli de saison ; historique des saisons conservé.
- **Négatives :** les ligues référencent des saisons : à chaque bascule, il faut décider quoi faire des ligues
  existantes (backfill des ligues, BUG-023).

## Références

US-053 (décision 3), US-077, US-078.
