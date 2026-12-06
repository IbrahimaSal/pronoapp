# ADR-002 — Base partagée : schéma `ds` possédé par le data-service, lu par l'API

- **Statut :** Proposé (rétroactif — motivations à confirmer)
- **Date :** 2026-12-06 (reconstitution)
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-001
- **Tickets :** BUG-025 (migrations au démarrage), US-113 (exemple de coût)

## Contexte

Faits établis :
- Une seule base Neon. Le data-service possède le schéma `ds` et ses migrations
  (`data-service/prisma/schema.prisma`, `schemas = ["ds"]`).
- L'API déclare `schemas = ["public", "ds"]` et redéclare `DsSport`, `DsCompetition`, `DsFixture` et les enums
  `ds` pour joindre matchs et pronostics (`api/prisma/schema.prisma`, section « miroir du data-service »). Elle ne
  migre jamais `ds`.
- L'ordre de mise en production est imposé : data-service (migration) puis API.

Motivations **à confirmer** : jointures directes match ↔ pronostic, une seule base gratuite chez Neon, simplicité ?

## Décision

Base partagée, propriété par schéma : chaque service migre son schéma ; l'API lit `ds` directement.

## Options étudiées

| Option | Bénéfices | Inconvénients | Verdict |
|---|---|---|---|
| **Base partagée, lecture directe de `ds`** | Jointures SQL, cohérence immédiate, une base | Couplage au schéma ; contrat implicite non vérifié à la compilation | **Retenue** |
| Base par service, API interroge le data-service en HTTP | Autonomie, contrat explicite | Jointures impossibles, latence, cohérence différée | Non retenue |
| Base par service, réplication des matchs dans l'API par événements | Autonomie, lectures locales | Copie à maintenir, rattrapage, double vérité | Non retenue |

## Conséquences

- **Positives :** requêtes de classement et de points simples ; pas de copie de données.
- **Négatives :** chaque changement de `ds` exige la mise à jour du miroir et un ordre de mise en prod ; une
  divergence casse l'API à l'exécution (DETTE-002).
- **Compromis acceptés :** couplage de données en échange de la simplicité des requêtes. Dans le vocabulaire du livre,
  les deux services forment un même *quantum architectural* par la base.

## Vérification (fitness functions)

- À créer : test qui compare les colonnes `ds` des deux schémas Prisma et échoue en cas d'écart.
- L'API n'écrit jamais dans `ds` (à vérifier par une recherche d'écritures sur les modèles `Ds*`).

## Conditions de réévaluation

- Si l'API doit écrire dans `ds`, ou si `ds` change à chaque ticket.
- Si les services doivent être déployés sur des bases ou régions différentes.

## Références

`api/prisma/schema.prisma`, `data-service/prisma/schema.prisma`, `*/entrypoint.sh`, US-113 (Notes techniques).
