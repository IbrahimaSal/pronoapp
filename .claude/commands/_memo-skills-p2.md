# Mémo — Skills à créer plus tard

> Rappel des skills domaine encore manquants. Créer uniquement quand le ticket correspondant démarre, en lisant le code réel à ce moment.

## Skills couvertes par les nouveaux skills couche (à NE PLUS créer)

| Ancien plan P2 | Remplacé par |
|---|---|
| `api-module.md` | `/back-impl` |
| `mobile-components.md` | `/mobile-impl` + `/mobile-ui` |
| `mobile-screen.md` | `/mobile-impl` |
| `mobile-form.md` | `/mobile-impl` |

## Skills domaine encore à créer

### `api-scoring.md` — pour US-007 + US-008
Déclencher : démarrage US-007 (BDD scoring).
Contenu : interface `IEvaluator`, signature `evaluate(prediction, result, config)`, pipeline ordonné BASE → MULTIPLIER → BONUS_MATCH → BONUS_META → PENALTY → floor, breakdown JSONB par règle, seed des 64 règles via upsert sur `key`.
Vigilance : pipeline séquentiel — un bug d'ordre change le résultat sans erreur visible. `submitted_at` ≠ `created_at` sur upserts early bird.

### `data-sync.md` — pour US-003
Déclencher : démarrage US-003 (sync calendriers au bootstrap).
Contenu : `onApplicationBootstrap` data-service, sync séquentiel + délai inter-compétition pour rate limit provider, upsert idempotent fixtures, erreur isolée par compétition (continue les autres), pattern BullMQ consumer.
Vigilance : tester avec données provider réelles, pas des mocks.

## Skills déjà NON nécessaires

Couvert par l'existant ou prématuré :

| Tâche | Couvert par |
|---|---|
| Revue qualité code | `/simplify` |
| Revue de bugs indépendante | subagent `code-reviewer` (`.claude/agents/`) |
| Revue sécurité | `/security-review` |
| Gestion backlog | `/chef-projet` |
| Tests | `/tests-acceptation` (quoi prouver, subagent `test-designer`) + `/test-strategy` (comment) + skills couche |
| Décisions d'architecture | `/decision-archi`, `/adr`, `/revue-archi` (`docs/architecture/`) |
| Formation architecture | `/formation-archi` (`docs/learning/`) |
| Sport data | `/sport-expert` → expert provider |
