# Mémo — Skills P2 à créer

> Ce fichier est un rappel des skills domaine à créer quand les tickets P2 correspondants démarrent.
> Ne pas créer un skill avant d'en avoir besoin — chaque skill doit être écrit en lisant le code réel du projet à ce moment-là.

---

## Skills à créer (par ordre de priorité P2)

### `api-scoring.md` — Pour US-007 + US-008
**Déclencher quand** : US-007 (BDD scoring) démarre.

**Contenu à couvrir** :
- Pattern d'extension du module scoring existant (`api/src/modules/scoring/`)
- Convention des évaluateurs : interface `IEvaluator`, signature `evaluate(prediction, result, config)`
- Pattern seed pour les 64 règles (transactions Prisma, idempotence via upsert sur `key`)
- Migrations Prisma pour les nouveaux champs `scoring_rules`, `predictions`, `global_settings`, `league_rules`
- Pipeline de calcul : ordre strict BASE → MULTIPLIER → BONUS_MATCH → BONUS_META → PENALTY → floor
- Gestion du `breakdown` JSONB par règle
- Tests unitaires des évaluateurs (cas nominaux + edge cases)

**Points de vigilance** :
- Le pipeline est séquentiel et ordonné — un bug dans l'ordre change le résultat sans erreur visible
- `submitted_at` ≠ `created_at` pour les upserts early bird
- Supervision humaine requise pour la validation des cas limites du pipeline

---

### `api-module.md` — Pour US-002 + US-004
**Déclencher quand** : US-002 (gestion compétitions) ou US-004 (gestion users) démarre.

**Contenu à couvrir** :
- Scaffold complet d'un module NestJS (module, controller, service, repository, mapper, entity)
- Pattern pagination : `{ data, total, page, limit }`
- Pattern guard admin : `@Roles(Role.ADMIN, Role.SUPERADMIN)` sur les controllers
- Pattern AllSports API call depuis l'API (via HTTP client, pas depuis data-service)
- Cascade delete avec Prisma : ordre FK + transaction
- Tests d'intégration avec Supertest

---

### `data-sync.md` — Pour US-003
**Déclencher quand** : US-003 (sync calendriers au démarrage) démarre.

**Contenu à couvrir** :
- Pattern `onApplicationBootstrap` dans le data-service
- Sync séquentiel avec délai inter-compétition (1s) pour respecter les rate limits AllSports
- Pattern upsert idempotent pour les fixtures
- Gestion erreurs : une compétition qui échoue → log + continue les autres (jamais de crash global)
- Pattern BullMQ consumer (référence dans `worker/`)
- 5 cas de test obligatoires (voir `docs/specs-admin-roles.md` §4.6) :
  1. Démarrage normal — toutes les compétitions syncées
  2. AllSports timeout sur une compétition — les autres continuent
  3. Doublon fixture (upsert) — pas de duplication
  4. Fixture hors `[season_start, season_end]` — ignoré
  5. Compétition sans `season_start` — skippée avec warning

**Supervision humaine requise** : tester avec des données AllSports réelles, pas des mocks.

---

### `mobile-components.md` — Pour US-021
**Déclencher quand** : US-021 (Design System Atomic) démarre.

**Contenu à couvrir** :
- Structure atomic design : `atoms/`, `molecules/`, `organisms/`
- Design tokens : palette de couleurs, typographie, spacing (depuis `docs/v2/pronoapp-atomic-design.html`)
- Pattern composant React Native avec TypeScript strict
- Pattern StyleSheet vs styled-components (vérifier le choix fait dans le code existant)
- `PredictionFormUnit` : saisie directe clavier numérique — **SANS boutons +/-** (cf. spec §7.1)
- Champ `logoUrl` optionnel sur `MatchCard` et `LeagueCard` avec fallback initiales
- Migration des écrans existants vers les atoms/molecules

---

### `mobile-screen.md` — Pour US-009 + US-010 + US-022 + US-023
**Déclencher quand** : US-009 (PredictionForm v2) démarre.

**Contenu à couvrir** :
- Pattern écran React Native : chargement, états vides, erreur réseau, pull-to-refresh
- Navigation React Navigation : stack, tabs, paramètres typés
- Pattern service call avec React Query ou équivalent (vérifier l'existant)
- Skeleton loading : jamais d'écran blanc, jamais de spinner seul
- Countdown timer en temps réel (pour `PredictionForm`)
- Pattern formulaire avec validation et submit désactivé si champ vide

---

### `mobile-form.md` — Pour US-009 spécifiquement
**Déclencher quand** : US-009 (PredictionForm v2) démarre — après `mobile-screen.md`.

**Contenu à couvrir** :
- `ScoreInput` : `keyboardType="numeric"`, placeholder "–", validation max (99/999), suppression → vide
- Sections collapsibles (Section 2 BONUS)
- Calcul temps réel du récapitulatif points (100% côté client — pas d'appel API)
- Soumission avec `bonus_predictions` JSONB + `submitted_at`
- Toast de confirmation + haptic light
- Upsert transparent : différencier création vs mise à jour dans le message

---

## Rappel — Skills NON nécessaires

Ces tâches sont couvertes par les skills existants ou ne nécessitent pas de skill dédié :

| Tâche | Couvert par |
|---|---|
| Revue qualité code | `/simplify` (existant) |
| Revue sécurité | `/security-review` (existant) |
| Gestion backlog | `/chef-projet` (existant) |
| Tests unitaires | Inclus dans chaque skill domaine |
| Agents autonomes | Prématuré — supervision humaine privilégiée |
