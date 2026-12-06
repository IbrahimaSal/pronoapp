# ADR-010 — Machine à états des matchs, événements Redis pub/sub, tâches BullMQ

- **Statut :** Proposé (rétroactif — motivations à confirmer)
- **Date :** 2026-03-10 (`1300e75`)
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-008, ADR-020

## Contexte

Faits établis :
- `FixtureStateMachine` gère les transitions (`SCHEDULED → LIVE → FINISHED`, suspendu…) et publie sur Redis
  `fixture:<id>:events` : `MATCH_STARTED`, `MATCH_FINISHED`, `MATCH_SUSPENDED`, `SCORE_UPDATE`
  (`data-service/src/worker/state-machine/fixture.state-machine.ts`).
- L'API s'abonne (`psubscribe('fixture:*:events')`) et calcule les points à `MATCH_FINISHED`
  (`api/src/modules/events/application/match-finished.listener.ts`).
- Redis pub/sub ne conserve rien. Compensation : au démarrage, l'API note les matchs `FINISHED` qui ont encore des
  pronostics `PENDING`.
- BullMQ (au moins une fois, reprises) sert aux tâches périodiques du data-service (`sync-daily`, `livescore`,
  `stale-resolver`, `backfill-single`), pas aux événements de match.

Motivations **à confirmer** : diffuser un même événement à l'API et aux passerelles du direct, simplicité ?

## Décision

Chorégraphie : le data-service publie des événements de match sur Redis pub/sub, l'API réagit. Les tâches
périodiques passent par BullMQ. Une transition de statut ne peut passer que par la machine à états.

## Options

| Option | Bénéfices | Inconvénients |
|---|---|---|
| **Redis pub/sub + rattrapage au démarrage** | Simple, plusieurs abonnés | Au plus une fois ; rattrapage seulement au démarrage de l'API |
| File BullMQ pour le calcul des points | Au moins une fois, reprises | Un seul consommateur par message ; calcul à rendre idempotent |
| Redis Streams, groupe de consommateurs | Persistance, reprise | Acquittements à gérer |
| Appel HTTP du data-service vers l'API | Explicite | Couplage temporel |

## Conséquences

- **Positives :** un canal sert l'API et le direct ; l'API ne dépend pas de la disponibilité du data-service.
- **Négatives :** un `MATCH_FINISHED` perdu pendant que l'API tourne n'est noté qu'au prochain démarrage (élément à
  investiguer). Des matchs sont aussi restés ouverts faute de transition (BUG-020, BUG-034) : la machine à états
  refuse certaines transitions (`FINISHED → SCHEDULED`), d'où des chemins de contournement (`upsertFixtureStatusDirect`
  du rattrapage).
- **Compromis :** cohérence à terme des points, bornée par le prochain démarrage de l'API.

## Vérification (fitness functions)

- Aucun match `FINISHED` depuis plus d'une heure avec des pronostics `PENDING`.
- Calcul des points idempotent (un match noté deux fois donne le même résultat).

## Conditions de réévaluation

- Pronostics non notés constatés en production ; API sur plusieurs instances (chaque instance recevrait le message).

## Références

Commit `1300e75` ; `fixture.state-machine.ts` ; `match-finished.listener.ts` ; BUG-020, BUG-034.
