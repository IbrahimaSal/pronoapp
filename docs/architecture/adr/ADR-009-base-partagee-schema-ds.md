# ADR-009 — Base partagée : schéma `ds` possédé par le data-service, lu par l'API

- **Statut :** Proposé (rétroactif — motivation partiellement écrite dans les commits)
- **Date :** 2026-03-10 (`317bdc8`, `f9d4fa0`)
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-004, ADR-008, ADR-022

## Contexte

Faits établis :
- `317bdc8` : « use shared DATABASE_URL instead of separate DB » ; `f9d4fa0` : tables `ds_*` dans le schéma `ds`,
  « for isolation, avoiding conflicts with api tables ».
- Le data-service migre `ds` (`schemas = ["ds"]`). L'API déclare `schemas = ["public", "ds"]` et redéclare
  `DsSport`, `DsCompetition`, `DsFixture` et les enums `ds` pour joindre matchs et pronostics, sans posséder leurs
  migrations (`api/prisma/schema.prisma`, section « miroir du data-service »).
- Le plan gratuit de Neon ne fournit qu'un nombre limité de calcul (ADR-004) : une seconde base aurait doublé la
  consommation (analyse, non écrite à l'époque).

Motivation **à confirmer** : jointures directes match ↔ pronostic, une seule base gratuite ?

## Décision

Base partagée, propriété par schéma : chaque service migre son schéma, l'API lit `ds` directement.

## Options

| Option | Bénéfices | Inconvénients |
|---|---|---|
| **Base partagée, lecture directe de `ds`** | Jointures SQL, cohérence immédiate, une base | Couplage au schéma, contrat implicite non vérifié à la compilation |
| Base par service, l'API interroge le data-service en HTTP | Autonomie, contrat explicite | Jointures impossibles, latence, cohérence différée |
| Base par service, copie des matchs dans l'API par événements | Autonomie, lectures locales | Copie et rattrapage à maintenir |

## Conséquences

- **Positives :** requêtes de points et de classements simples.
- **Négatives :** chaque changement de `ds` exige la mise à jour du miroir et un ordre de mise en production
  (data-service puis API) ; une divergence casse l'API à l'exécution (DETTE-002, exemple d'US-113). En 2026-06, `db
  push --accept-data-loss` depuis deux schémas Prisma sur `ds` a pu supprimer des tables (BUG-025).
- **Compromis :** couplage de données en échange de requêtes simples. Vocabulaire du livre : par la base, API et
  data-service forment un même *quantum architectural*.

## Vérification (fitness functions)

- À créer : test qui compare les colonnes `ds` des deux schémas Prisma.
- L'API n'écrit jamais dans `ds` (recherche d'écritures sur les modèles `Ds*`).

## Conditions de réévaluation

- L'API doit écrire dans `ds` ; `ds` change à chaque ticket ; services sur des bases ou régions différentes.

## Références

Commits `317bdc8`, `f9d4fa0` ; `api/prisma/schema.prisma` ; `data-service/prisma/schema.prisma` ; US-113, BUG-025.
