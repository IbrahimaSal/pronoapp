# ADR-019 — Cotes par The Odds API, appariées à l'ingestion

- **Statut :** Accepté (rétroactif — documenté dans US-055)
- **Date :** 2026-06-24 (`d1d109e`)
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-016, ADR-018

## Contexte

Le multiplicateur de points (ADR-016) a besoin de cotes ; football-data.org n'en fournit pas.

## Décision

- The Odds API, plan gratuit (500 requêtes par mois), cotes 1X2.
- Appariement entre les matchs des deux fournisseurs **une seule fois, à l'ingestion** ; cotes stockées sur
  `ds_fixtures`. À la soumission d'un pronostic, l'API lit la cote en base et la fige sur le pronostic.
- Table de correspondance des noms d'équipes dans un fichier TypeScript versionné (noms stables, recherche
  instantanée), pas en base.

## Conséquences

- **Positives :** aucune requête externe au moment du pronostic ; quota tenu.
- **Négatives :** une équipe absente de la table de correspondance n'a pas de cote ; les matchs déjà en base
  n'étaient pas complétés (BUG-019 : 0 match sur 261 avait des cotes avant correction).

## Références

US-055, BUG-019, `data-service/` (client et correspondance des cotes).
