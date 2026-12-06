# ADR-003 — Événements de match par Redis pub/sub, rattrapage au démarrage

- **Statut :** Proposé (rétroactif — motivations à confirmer)
- **Date :** 2026-12-06 (reconstitution)
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-001, ADR-002

## Contexte

Faits établis :
- La machine à états du data-service publie sur Redis `fixture:<id>:events` : `MATCH_STARTED`, `MATCH_FINISHED`,
  `MATCH_SUSPENDED`, `SCORE_UPDATE` (`data-service/src/worker/state-machine/fixture.state-machine.ts`).
- L'API s'abonne (`psubscribe('fixture:*:events')`) et calcule les points à `MATCH_FINISHED`
  (`api/src/modules/events/application/match-finished.listener.ts`).
- Redis pub/sub ne conserve rien : un message publié pendant que l'API est déconnectée est perdu. Pour compenser,
  l'API note au démarrage tous les matchs `FINISHED` qui ont encore des pronostics `PENDING`.
- BullMQ (au moins une fois) est déjà présent, mais réservé aux tâches internes du data-service et à `backfill-single`.

Motivations **à confirmer** : diffusion simultanée vers l'API et les passerelles socket/SSE, simplicité ?

## Décision

Chorégraphie : le data-service publie des événements de match sur Redis pub/sub ; l'API réagit. La perte d'un
message est compensée par un rattrapage au démarrage de l'API.

## Options étudiées

| Option | Bénéfices | Inconvénients | Verdict |
|---|---|---|---|
| **Redis pub/sub + rattrapage au démarrage** | Simple, diffusion à plusieurs abonnés, déjà en place | Au plus une fois ; rattrapage seulement au démarrage | **Retenue** |
| File BullMQ dédiée au calcul des points | Au moins une fois, reprises, visibilité | Un consommateur par message (pas de diffusion) ; idempotence du calcul requise | Non retenue (motif à confirmer) |
| Redis Streams avec groupe de consommateurs | Persistance, reprise après coupure | Plus de code, gestion des acquittements | Non étudiée à l'origine |
| Appel HTTP du data-service vers l'API | Synchrone, explicite | Couplage temporel : API indisponible, points perdus | Non retenue |

## Conséquences

- **Positives :** un seul canal sert l'API et le direct ; aucune dépendance de l'API envers la disponibilité du
  data-service.
- **Négatives :** un `MATCH_FINISHED` perdu pendant que l'API tourne n'est noté qu'au prochain démarrage de l'API
  (élément à investiguer du registre de dette).
- **Compromis acceptés :** cohérence à terme du score, bornée par le prochain démarrage de l'API.

## Vérification (fitness functions)

- Contrôle périodique : nombre de matchs `FINISHED` depuis plus d'une heure avec des pronostics `PENDING` (doit être 0).
- Le calcul des points doit rester idempotent (un match noté deux fois donne le même résultat) : test existant à
  identifier.

## Conditions de réévaluation

- Si le contrôle ci-dessus trouve des pronostics non notés en production.
- Si l'API passe à plusieurs instances (chaque instance recevrait le message : double calcul).

## Références

`fixture.state-machine.ts`, `match-finished.listener.ts`, `docs/specs-techniques-data-service.md` § Patterns Redis.
