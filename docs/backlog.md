# Backlog PronoApp

> Géré par le skill `/chef-projet`. Format : US-XXX (user stories), BUG-XXX (bugs).  
> Dernière mise à jour : 2026-05-17

---

## Méthode de travail

### Vertical Slice
Chaque story livre une tranche fonctionnelle end-to-end : API + mobile si applicable. On ne livre pas de migration BDD seule, pas de service sans écran, pas d'écran sans endpoint. Le livrables est testable manuellement en quelques minutes.

### Principes INVEST
| Principe | Application dans ce projet |
|---|---|
| **Independent** | Chaque story se développe sans attendre qu'une autre soit terminée. Les dépendances techniques (migrations) sont incluses dans la story qui en a besoin en premier. |
| **Negotiable** | Le périmètre d'une story peut être réduit si la livraison du cœur de valeur est possible sans certains edge cases. |
| **Valuable** | Toute story apporte une valeur visible : soit à l'utilisateur final, soit à l'équipe (outil dev indispensable). |
| **Estimable** | L'effort est chiffrable en story points avant de démarrer. Si on ne sait pas estimer, la story se re-discute. |
| **Small** | Terminable en 2-4 jours. Au-delà de 8 pts, on découpe. |
| **Testable** | Chaque story a des critères d'acceptation vérifiables manuellement. Toute erreur est inacceptable. |

### Ordre de livraison global
> **SUPERADMIN → ADMIN → League Admin → Robustesse backend → Scoring → Mobile → UI**

La robustesse du système (live, résultats, sync) passe avant toute refonte UI.

### Règle qualité absolue
> Aucune erreur ne passe en livraison. Les écrans live, résultats et compétitions doivent s'afficher sans crash, sans spinner infini, sans donnée incohérente. Toute régression bloque la livraison.

---

## 🔴 P1 — Bloquant / Fondations

*(vide — US-001 terminé, voir section ✅ Terminés)*

---

## 🟠 P2 — Important

> **Ordre de livraison : SUPERADMIN (suite) → ADMIN → League Admin → Robustesse backend → Scoring fondation → AdminScoring → Pipeline scoring → Mobile fonctionnel → UI**

---

### US-004 — Gestion des utilisateurs (ADMIN + SUPERADMIN)
**Priorité** : P2  
**Module(s)** : `api/src/modules/admin`, `mobile/src/screens/AdminUsers*`  
**Statut** : 🔵 À faire  
**Dépend de** : US-001 (guards), US-002 (AdminDashboard)

> En tant qu'ADMIN ou SUPERADMIN, je veux consulter, modifier et suspendre des comptes utilisateurs depuis l'app mobile, et en tant que SUPERADMIN, modifier leur rôle.

### Critères d'acceptation
- [ ] `GET /admin/users` — liste paginée (email, username, rôle, statut, date inscription)
- [ ] `GET /admin/users/:id` — détail complet du profil
- [ ] `PATCH /admin/users/:id` — modifier username, email, avatar, statut (suspendu/actif)
- [ ] `PATCH /admin/users/:id/role` — changer rôle USER ↔ ADMIN *(SUPERADMIN uniquement)*
- [ ] Un compte suspendu ne peut plus se connecter (401 avec message explicite)
- [ ] AdminUsersScreen : SearchBar (email/username), FlatList paginée (avatar, username, email, badge rôle, statut)
- [ ] AdminUserDetailScreen : affichage complet + formulaire édition (username, email) + toggle "Suspendu"
- [ ] AdminUserDetailScreen : sélecteur rôle USER/ADMIN visible uniquement si le viewer est SUPERADMIN

**Story points** : 8

---

### US-016 — AdminLeagueRules : personnalisation scoring par ligue (ADMIN de ligue)
**Priorité** : P2  
**Module(s)** : `api/src/modules/leagues/`, `mobile/src/screens/AdminLeagueRules*`  
**Statut** : 🔵 À faire  
**Dépend de** : US-007 (table league_rules), US-008 (scoring engine lit les overrides)

> En tant qu'ADMIN d'une ligue, je veux personnaliser les règles de scoring de ma ligue, afin de créer une expérience différenciée pour mes membres.

### Critères d'acceptation
- [ ] Accessible depuis LeagueDetailScreen (si rôle ADMIN ou SUPERADMIN dans la ligue)
- [ ] Écran AdminLeagueRulesScreen : liste des règles actives globalement avec défaut vs. override
- [ ] Admin peut ajuster les points dans [min_points, max_points] par règle
- [ ] Admin peut désactiver une règle active (pas activer une règle désactivée globalement — grisée + tooltip)
- [ ] Bouton "Réinitialiser aux valeurs globales" (confirmation requise)
- [ ] Endpoint `GET /leagues/:id/rules`, `PUT /leagues/:id/rules`
- [ ] Le scoring engine lit les league_rules au calcul (fallback default_points si absent)

### Notes techniques
- Testable : admin augmente "Vainqueur correct" à 45 pts → scoring d'une prédiction dans cette ligue applique 45 pts

**Story points** : 5

---

### US-003 — Synchronisation des calendriers au démarrage (data-service) *(CRITIQUE)*
**Priorité** : P2  
**Module(s)** : `data-service/src/worker/`  
**Statut** : 🔵 À faire  
**Dépend de** : US-001 (compétitions en BDD)

> En tant que système, je veux que les calendriers de toutes les compétitions en base soient re-synchronisés à chaque démarrage du data-service, afin de garantir que les fixtures sont toujours à jour.

### Critères d'acceptation
- [ ] `onApplicationBootstrap` lance le sync séquentiel (1 compétition à la fois, délai 1s entre chaque)
- [ ] Upsert idempotent — pas de doublons si le sync est relancé
- [ ] Fixtures dont `scheduled_at` est hors `[season_start, season_end]` ignorés silencieusement
- [ ] Erreur AllSports sur une compétition → logger + continuer les autres (pas de crash global)
- [ ] Log par compétition : nb créés / nb mis à jour / nb ignorés / erreurs
- [ ] Compétition sans `season_start` ou `season_end` → skippée avec warning, pas de crash

### Notes techniques
- **Les erreurs sur cette partie sont TOTALEMENT INACCEPTABLES.** Ce service doit être rigoureusement implémenté et testé.
- Vérifications impératives :
  - [ ] Fixture déjà en base non dupliqué après re-sync
  - [ ] Fixture hors saison ignoré même si retourné par AllSports
  - [ ] Erreur AllSports sur une compétition → les autres continuent
  - [ ] Statut mis à jour correctement (SCHEDULED → FINISHED après résultat)
  - [ ] `season_start` / `season_end` null → compétition skippée avec warning, pas de crash

**Story points** : 8

---

### US-006 — Data quality : 0 erreur sur live, résultats et compétitions
**Priorité** : P2  
**Module(s)** : `api/`, `data-service/`, `mobile/src/screens/LiveScreen`, `ResultsScreen`, `SportEventsScreen`, `mobile/src/types/`  
**Statut** : 🔵 À faire

> En tant qu'utilisateur, je veux que les écrans Live, Résultats et Compétitions s'affichent sans aucune erreur avec des données cohérentes, afin d'avoir confiance dans l'application.

### Critères d'acceptation
- [ ] LiveScreen : s'affiche sans crash pour les 3 états (matchs LIVE, aucun match, erreur réseau)
- [ ] ResultsScreen : affiche le score réel correct des matchs terminés (home/away non inversés)
- [ ] SportEventsScreen : affiche uniquement les compétitions actives saison courante
- [ ] Zéro erreur JS dans la console mobile sur ces 3 écrans avec des données AllSports réelles
- [ ] `mobile/src/types/event.types.ts` et `prediction.types.ts` alignés sur les payloads API actuels
- [ ] État vide propre sur chaque écran (pas de spinner infini, pas de liste vide sans message)
- [ ] Pull-to-refresh fonctionnel sur les 3 écrans

### Notes techniques
- Auditer le remapping des champs AllSports (status, scores, équipes) dans le data-service
- Vérifier les types après suppression du RugbyPredictionForm et rugby validator
- Quality gate : tester manuellement avec des données réelles avant de valider

**Story points** : 5

---

### US-007 — Fondation BDD scoring v2 + catalogue 64 règles
**Priorité** : P2  
**Module(s)** : `api/src/common/seed/`, migrations Prisma, `api/src/modules/scoring/`  
**Statut** : 🔵 À faire

> En tant que système, je veux une base de données scoring étendue avec les 64 règles seedées et exposées via API, afin que le moteur de calcul et les interfaces admin puissent s'appuyer sur un catalogue standardisé.

### Critères d'acceptation
- [ ] Migration Prisma `scoring_rules` : +category, +min_points, +max_points, +requires_input, +input_type, +evaluator_config, +is_default, +display_order, +description
- [ ] Migration Prisma `league_rules` : table créée (league_id FK, rule_id FK, points, is_active, UNIQUE)
- [ ] Migration Prisma `predictions` : +bonus_predictions JSONB, +odds_home, +odds_draw, +odds_away, +odds_multiplier DECIMAL, +submitted_at, +points_base, +points_bonus_match, +points_bonus_meta, +points_multiplier, +points_penalty, +scoring_status ENUM (tous nullable/avec défaut — rétro-compatible)
- [ ] Migration Prisma `global_settings` : nouvelle table (key, value JSONB, label, category, value_type, is_public)
- [ ] Seed : 64 règles avec valeurs par défaut, min_points, max_points, evaluator, display_order (voir catalogue specs v2 §1)
- [ ] Seed : 14 paramètres globaux dans global_settings (voir specs v2 §2.4)
- [ ] Endpoint `GET /scoring/rules?sport=` : retourne règles actives groupées par catégorie
- [ ] Endpoint `GET /scoring/settings` : retourne paramètres globaux (is_public=true uniquement)

### Notes techniques
- Testable : `GET /api/scoring/rules?sport=football` retourne 26 règles structurées
- Ne pas modifier le scoring engine dans ce ticket (US-008)

**Story points** : 8

---

### US-015 — AdminScoring : règles globales et paramètres (SUPERADMIN)
**Priorité** : P2 *(monté de P3)*  
**Module(s)** : `api/src/modules/admin`, `mobile/src/screens/AdminScoring*`  
**Statut** : 🔵 À faire  
**Dépend de** : US-001 (guards), US-007 (catalogue 64 règles), US-002 (AdminDashboard — ajouter tuile Scoring)

> En tant que SUPERADMIN, je veux consulter et modifier les règles de scoring globales depuis l'app, afin d'ajuster les valeurs de points et activer ou désactiver des règles.

### Critères d'acceptation
- [ ] AdminDashboardScreen : tuile **Scoring** ajoutée (SUPERADMIN uniquement)
- [ ] AdminScoringScreen : liste des 64 règles groupées (onglets BASE / BONUS MATCH / BONUS META / MULTIPLICATEURS / MALUS)
- [ ] Toggle ON/OFF par règle (désactivation globale — s'applique à toutes les ligues)
- [ ] Indicateur "N ligues utilisent cette règle"
- [ ] Tap → AdminRuleDetailScreen : éditer default_points dans [min_points, max_points], toggle is_default
- [ ] AdminGlobalParamsScreen : 14 paramètres groupés (scoring / gameplay / features), sauvegarde globale
- [ ] Historique des 10 dernières modifications (date + auteur)
- [ ] Endpoint `GET /admin/scoring/rules`, `PATCH /admin/scoring/rules/:id`
- [ ] Endpoint `GET /admin/scoring/settings`, `PUT /admin/scoring/settings`

### Notes techniques
- Testable : SUPERADMIN désactive "Score exact" → le prochain scoring ne l'évalue plus

**Story points** : 8

---

### US-008 — Pipeline scoring v2 : BASE + MULTIPLIER + PENALTY
**Priorité** : P2  
**Module(s)** : `api/src/modules/scoring/domain/evaluators/`, `api/src/modules/predictions/`  
**Statut** : 🔵 À faire  
**Dépend de** : US-007 (BDD étendue)

> En tant que système, je veux que les points BASE, les multiplicateurs de cote et les pénalités soient calculés correctement après chaque match terminé, afin que les joueurs reçoivent leurs points avec précision.

### Critères d'acceptation
- [ ] Évaluateurs BASE football (8) : exact_score, correct_winner, exact_goal_diff, btts, over_x_goals, under_x_goals, correct_ht_winner, exact_ht_score
- [ ] Évaluateurs BASE basketball (6) : correct_winner, exact_score, near_score (±3 pts), exact_goal_diff, margin_range (±10 pts), correct_ot
- [ ] Évaluateurs BASE tennis (5) : correct_winner, correct_sets_ratio, exact_set_count, exact_set_score, correct_tiebreak
- [ ] Évaluateurs MULTIPLIER (7 paliers) : snapshot `odds_multiplier` calculé et stocké à la soumission du prono
- [ ] Évaluateurs PENALTY : penalty_exact_opposite (−15), penalty_wrong_5_goals (−10)
- [ ] Pipeline : points_base × odds_multiplier − penalty, floor à 0 (global_settings.scoring.points_floor)
- [ ] Champ `breakdown` JSONB : [{ruleKey, label, points, satisfied}] par règle évaluée
- [ ] `scoring_status` → 'SCORED' après calcul
- [ ] `POST /predictions` : écrit odds_home/draw/away/multiplier + submitted_at au moment de la soumission
- [ ] Formule : `points_earned = max(floor, round(points_base × multiplier) − penalty)`

### Notes techniques
- Testable : match FINISHED → trigger scoring → prediction.points_earned calculé + breakdown cohérent
- Les évaluateurs existants (correct-winner, exact-score, correct-goal-difference, odds-multiplier) à aligner sur les nouvelles signatures
- submitted_at distinct de created_at pour les upserts

**Story points** : 8

---

### US-009 — PredictionForm v2 : saisie directe + prédictions bonus
**Priorité** : P2  
**Module(s)** : `mobile/src/components/predictions/`, `mobile/src/screens/PredictionFormScreen`  
**Statut** : 🔵 À faire  
**Dépend de** : US-007 (endpoint /scoring/rules), US-008 (multiplier au submit)

> En tant qu'utilisateur, je veux saisir mes prédictions directement sur un clavier numérique et pouvoir optionnellement prédire des événements bonus, afin de pronostiquer plus vite et augmenter mes points potentiels.

### Critères d'acceptation
- [ ] Section 1 (SCORE) : inputs numériques natifs (keyboardType="numeric"), suppression des boutons +/-
- [ ] Section 1 : cote de la prédiction affichée en temps réel ("⚡ ×2.0 — ~160 pts potentiels")
- [ ] Section 1 : countdown "Modifiable encore X h Y min"
- [ ] Section 1 : submit désactivé tant qu'un champ score est vide
- [ ] Section 2 (BONUS, collapsible, réduit par défaut) : premier buteur, 2 buteurs "anytime", toggle carton rouge (+ quelle équipe), tranche horaire premier but (6 cases), toggle penalty, toggle CSC
- [ ] Section 2 visible uniquement si `features.buteurs_enabled = true` (appel GET /scoring/settings)
- [ ] Section 3 (RÉCAP) : sous-total base estimé + ×multiplicateur + total max estimé, mis à jour en temps réel côté client
- [ ] Soumission : `POST /predictions` inclut `bonus_predictions` JSONB + `submitted_at`
- [ ] Formulaire tennis : sets ajoutables dynamiquement ([+ Ajouter un set] / [- Supprimer le dernier set])
- [ ] Toast "✓ Prono enregistré" + haptic light à la soumission
- [ ] Upsert transparent : "Ton prono a été mis à jour" si prono déjà existant

### Notes techniques
- Valeur max score : 99 pour football/tennis, 999 pour basketball
- Le calcul du récap est 100% côté client — utiliser les règles chargées depuis GET /scoring/rules

**Story points** : 8

---

### US-010 — MyPredictions + ScoringBreakdown
**Priorité** : P2  
**Module(s)** : `mobile/src/screens/` (2 nouveaux écrans), `api/src/modules/predictions/`  
**Statut** : 🔵 À faire  
**Dépend de** : US-008 (scoring calculé)

> En tant qu'utilisateur, je veux consulter l'historique de mes pronostics et voir le détail règle par règle des points gagnés, afin de comprendre comment mes points sont calculés.

### Critères d'acceptation
- [ ] Écran MyPredictionsScreen : liste paginée de mes prédictions, filtrables (Tous / En attente / Gagnés / Ratés / En cours)
- [ ] Filtre par sport (Football / Basketball / Tennis)
- [ ] Chaque carte affiche : mon prono, le résultat réel, les points gagnés, le statut (✅/🟡/⏳)
- [ ] État vide : "Aucun pronostic" + CTA "Voir les matchs à venir"
- [ ] Tap sur une carte → ScoringBreakdownScreen
- [ ] Écran ScoringBreakdownScreen : détail règle par règle (✅/❌ + points)
- [ ] ScoringBreakdown : sous-total base, ×multiplicateur, +bonus, −pénalités, TOTAL FINAL (animé)
- [ ] Endpoint `GET /predictions/me?sport=&status=&page=` retourne prédictions paginées avec breakdown JSON
- [ ] Accessible depuis ProfileScreen ou barre de navigation principale

### Notes techniques
- Testable : après un match SCORED, ouvrir MyPredictions → tap → voir breakdown détaillé

**Story points** : 5

---

### US-026 — MatchDetail : écran détail d'un match (timeline, stats, composition)
**Priorité** : P2
**Module(s)** : `api/src/modules/events/`, `data-service/src/worker/`, `mobile/src/screens/MatchDetailScreen`
**Statut** : 🔵 À faire
**Dépend de** : US-001 ✅, US-003 (consumer livescore enrichi)

> En tant qu'utilisateur, je veux accéder au détail complet d'un match en cours ou terminé (timeline des événements, statistiques, compositions) depuis n'importe quel endroit où un match est affiché, afin de suivre ou analyser un match en profondeur.

### Critères d'acceptation

**Accès**
- [ ] Icône ℹ️ visible sur chaque carte match dans ResultsScreen, SportEventsScreen, LiveScreen et PredictionFormScreen
- [ ] Icône visible uniquement si le match est EN_COURS ou FINISHED — masquée si SCHEDULED
- [ ] Tap → MatchDetailScreen (navigation push depuis n'importe quel écran parent)

**MatchDetailScreen — contenu**
- [ ] En-tête : logos équipes, score actuel, statut (minute / HT / FT / AET), compétition
- [ ] Onglet **TIMELINE** : liste chronologique des événements (buts ⚽, cartons 🟨🟥, remplacements 🔄) avec minute et joueur
- [ ] Onglet **STATS** : tableau comparatif domicile/extérieur (possession, tirs cadrés, corners, cartons — selon disponibilité AllSports)
- [ ] Onglet **COMPOS** : compositions des deux équipes (XI titulaire + remplaçants) — affichage liste, pas schéma tactique
- [ ] Si données absentes pour un onglet : message "Données non disponibles" — pas de crash
- [ ] Match EN_COURS : indicateur de fraîcheur des données visible ("Mis à jour il y a X min")

**Stratégie de cache (DB comme cache)**
- [ ] `ds_fixture_events` (buts, cartons, remplacements), `ds_fixture_stats`, `ds_fixture_scores` alimentés par le data-service
- [ ] Match FINISHED sans détails en DB → fetch on-demand `met=Fixtures` depuis AllSports → stockage permanent en DB
- [ ] Match EN_COURS → consumer livescore BullMQ existant étendu pour écrire les événements en temps réel (~1min de fraîcheur)
- [ ] API `GET /events/:id/details` : lit la DB, déclenche le fetch on-demand si nécessaire, retourne les données

**Rafraîchissement mobile**
- [ ] Match EN_COURS : pull-to-refresh manuel + auto-refresh toutes les 5 minutes côté mobile
- [ ] Match FINISHED : pas de rafraîchissement (données permanentes)

### Notes techniques
- `met=Fixtures` AllSports retourne `goalscorers`, `cards`, `substitutes`, `statistics`, `lineups` dans la même réponse — 1 seul appel suffit pour tout
- Structure `substitutes` ⚠️ : `home_scorer`/`away_scorer` sont des objets `{in, out, in_id, out_id}` — pas des strings (voir `/sport-data`)
- `info: "home"` dans goalscorers = but contre son camp en faveur de l'équipe domicile
- Football uniquement en v1 — basket et tennis ajoutés dans un ticket ultérieur si pertinent
- Le consumer livescore existant opère déjà sur les matchs LIVE : l'extension consiste à écrire les events/stats dans les tables dédiées en plus du statut fixture

### Contrat de données
- **Source** : AllSports `met=Fixtures` (leagueId + from/to couvrant la date du match)
- **Champs consommés** : `goalscorers[]`, `cards[]`, `substitutes[]`, `statistics[]`, `lineups{}`
- **Champs absents ou non fiables** : `lineups` absent pour les petits matchs / matchs récents non encore enrichis
- **Source de vérité pour le statut** : `ds_fixtures.status` (mis à jour par le consumer livescore)
- **Risques de mapping** : `substitutes` réutilise la structure des goalscorers — parser différemment selon `score === "substitution"`

**Story points** : 8

---

### US-021 — Design System Atomic : fondation composants mobile
**Priorité** : P2 *(livré après la robustesse et le scoring fonctionnel)*  
**Module(s)** : `mobile/src/components/` (refonte architecture)  
**Statut** : 🔵 À faire

> En tant que développeur, je veux une bibliothèque de composants organisée en Atoms → Molecules → Organisms, afin que tous les nouveaux écrans soient construits de façon cohérente et réutilisable.

### Critères d'acceptation
- [ ] **Atoms** : Button (Primary/Secondary/Danger/Ghost), Badge (Live/Upcoming/Todo/Done/Private/Public), Chip (Football/Basketball/Tennis), Avatar (sm/md/lg), Input, Toggle, design tokens (couleurs, typographie, spacing)
- [ ] **Molecules** : LeagueCard, MatchCard, LeaderboardEntry, OddsRow, PredictionFormUnit (**saisie directe clavier numérique — SANS boutons +/-**)
- [ ] **Organisms** : LeagueList, MatchList (modes : LEAGUE/RESULTS/ALL/LIVE), LeaderboardPanel (GLOBAL/LEAGUE/COMPETITION), BottomTabNavigator (5 onglets), PredictionForm
- [ ] Chaque composant est isolé dans `mobile/src/components/atoms/`, `molecules/`, `organisms/`
- [ ] Les écrans existants (Home, LeagueDetail, Live, Results…) migrent pour utiliser ces composants
- [ ] Logo/icône compétition et équipe : champ `logoUrl` optionnel sur MatchCard et LeagueCard, fallback initiales si absent

### Notes techniques
- Référence design : `docs/v2/pronoapp-atomic-design.html`
- PredictionFormUnit : clavier numérique natif uniquement (correction maquettes)
- Testable : ouvrir Home, LeagueDetail, Results — tous les composants utilisent les atoms/molecules, aucun style inline dupliqué
- **Précède les écrans UI enrichis** : US-018, US-019, US-022

**Story points** : 13

---

## 🟡 P3 — Améliorations

### US-027 — Tennis : compléter la whitelist WTA 1000 (Beijing, Wuhan, Shanghai, Paris)
**Priorité** : P3
**Module(s)** : `api/src/modules/admin/admin-competitions.service.ts`
**Statut** : 🔵 À faire
**Dépend de** : US-025 ✅

> En tant que SUPERADMIN, je veux que la section "Masters 1000" de l'écran tennis couvre également les WTA 1000 qui n'ont pas d'équivalent ATP dans la liste actuelle, afin que les tournois féminins majeurs soient tous accessibles.

### Critères d'acceptation
- [ ] Audit AllSports : vérifier les `league_key` pour WTA Beijing (China Open), WTA Wuhan, WTA Shanghai, WTA Paris et confirmer leur niveau de compétition (WTA 1000 ou inférieur)
- [ ] Ajouter dans `TENNIS_SCOPE_KEYS.MASTERS_1000` les IDs confirmés WTA 1000 absents de la liste actuelle
- [ ] Vérifier que Shanghai WTA (3758) et Paris WTA (1835) sont bien des WTA 1000 avant inclusion

### Notes techniques
- Consulter `/sport-data` — section whitelist tennis pour les IDs existants
- Le filtre `scope=MASTERS_1000` est déjà en place — seule la whitelist est à mettre à jour
- Aucune migration, aucun changement mobile requis

**Story points** : 1

---

### US-011 — Scoring BONUS_META : streak, early bird, full matchday
**Priorité** : P3  
**Module(s)** : `api/src/modules/scoring/domain/evaluators/`, `api/src/modules/users/`  
**Statut** : 🔵 À faire  
**Dépend de** : US-008 (pipeline scoring BASE)

> En tant qu'utilisateur, je veux être récompensé pour mes séries de pronostics corrects, ma rapidité et mes performances sur une journée, afin d'avoir un engagement durable.

### Critères d'acceptation
- [ ] Évaluateur early_bird : delta(submitted_at, scheduled_at) → +20 pts (>72h), +10 pts (24-72h), +5 pts (1-24h)
- [ ] Évaluateur streak : cross-sports et cross-compétitions, 4 paliers (+15/+30/+75/+200 pts), reset sur mauvais prono vainqueur
- [ ] Champ `streak_count` sur users (ou table user_streaks dédiée) mis à jour après chaque scoring
- [ ] Évaluateur full_matchday : tous matchs d'une ronde pronostiqués (min 3) → +30 pts
- [ ] Évaluateur upset : vainqueur correct avec cote > 3.0 → +40 pts
- [ ] Évaluateur jackpot : score exact avec cote outsider > 5.0 → +100 pts
- [ ] BONUS_META intégré dans le pipeline existant (étape f de la séquence scoring specs v2 §4)
- [ ] points_bonus_meta renseigné dans la prédiction

### Notes techniques
- Testable : prédire 3 matchs corrects consécutifs → vérifier bonus streak +15 pts après le 3ème
- Le streak ne reset pas si un match est annulé ou skipped

**Story points** : 5

---

### US-012 — Scoring BONUS_MATCH football : buteurs et cartons
**Priorité** : P3  
**Module(s)** : `api/src/modules/scoring/domain/evaluators/`, `data-service/`  
**Statut** : 🔵 À faire  
**Dépend de** : US-008 (pipeline), US-009 (bonus_predictions saisies)

> En tant qu'utilisateur, je veux être récompensé quand mes prédictions sur des événements intra-match (buteurs, cartons, penalties) sont correctes, afin d'avoir des enjeux tout au long du match.

### Critères d'acceptation
- [ ] Évaluateurs buteurs : first_scorer, anytime_scorer, brace_scorer (2+ buts), hattrick_scorer (3+ buts)
- [ ] Correspondance noms de joueurs : trim + lowercase + accent removal (pas de lookup API en v1)
- [ ] Source données : ds_fixture_events WHERE type IN ('GOAL','PENALTY_GOAL') — CSC exclus
- [ ] Évaluateurs cartons : red_card_any, red_card_team (équipe précise), player_carded
- [ ] Source données : ds_fixture_events WHERE type IN ('YELLOW_CARD','RED_CARD')
- [ ] Évaluateurs autres : penalty_scored, penalty_missed, own_goal, clean_sheet (home/away), first_goal_window (6 tranches de 15min)
- [ ] bonus_predictions (issu de US-009) pris en compte dans le pipeline scoring
- [ ] points_bonus_match renseigné dans la prédiction

### Notes techniques
- Testable : prédire Mbappé premier buteur → vérifier que first_scorer évalue correctement sur ds_fixture_events

**Story points** : 8

---

### US-013 — Gamification : badges, XP et niveau
**Priorité** : P3  
**Module(s)** : `api/src/modules/` (nouveau : gamification), `mobile/src/screens/BadgesScreen`  
**Statut** : 🔵 À faire  
**Dépend de** : US-008 (scoring calculé)

> En tant qu'utilisateur, je veux débloquer des badges et accumuler de l'XP pour progresser en niveau, afin d'avoir un sentiment de progression long terme.

### Critères d'acceptation
- [ ] Seed badges initiaux : Oracle (3 scores exacts consécutifs, EPIC), Early Bird (prono >72h, COMMON), Sniper (10 scores exacts football, RARE), Légendaire (condition secrète, LEGENDARY)
- [ ] Évaluation des conditions badges après chaque scoring (BadgeUnlockService)
- [ ] XP attribué proportionnellement aux points gagnés (1 XP = 1 pt)
- [ ] Niveau utilisateur calculé depuis l'XP total (table de progression configurable)
- [ ] Endpoint `GET /gamification/stats/me` : streak, XP, niveau, nb badges, % corrects
- [ ] Endpoint `GET /gamification/badges` : tous les badges (avec statut débloqué/verrouillé pour l'utilisateur courant)
- [ ] Écran BadgesScreen : onglets "Mes badges" / "Tous les badges", filtre sport/rareté
- [ ] Badges LEGENDARY : description cachée jusqu'au déverrouillage
- [ ] Animation "unlock" au premier affichage si badge récemment débloqué
- [ ] Accessible depuis ProfileScreen

### Notes techniques
- Testable : atteindre 3 scores exacts consécutifs → badge Oracle visible dans BadgesScreen

**Story points** : 8

---

### US-017 — AdminBadges : gestion des badges (SUPERADMIN)
**Priorité** : P3  
**Module(s)** : `api/src/modules/admin`, `mobile/src/screens/AdminBadges*`  
**Statut** : 🔵 À faire  
**Dépend de** : US-001 (guards), US-013 (badges existants), US-002 (AdminDashboard — ajouter tuile Badges)

> En tant que SUPERADMIN, je veux créer, modifier et supprimer des badges depuis l'app, afin de piloter le système de progression.

### Critères d'acceptation
- [ ] AdminDashboardScreen : tuile **Badges** ajoutée (SUPERADMIN uniquement)
- [ ] AdminBadgesScreen : liste de tous les badges (filtre sport / rareté)
- [ ] Tap → AdminBadgeEditScreen : formulaire (nom, description, icône URL, sport, rareté, condition JSON, is_active)
- [ ] [+ Créer un badge] : formulaire vide
- [ ] Suppression : soft delete (is_active = false) si badge déjà débloqué par des utilisateurs
- [ ] Endpoint `GET /admin/badges`, `POST /admin/badges`, `PATCH /admin/badges/:id`, `DELETE /admin/badges/:id`

### Notes techniques
- Testable : SUPERADMIN crée un badge "Diable Rouge" → visible dans AdminBadgesScreen et dans BadgesScreen mobile

**Story points** : 5

---

### US-014 — Live scoring provisoire
**Priorité** : P3  
**Module(s)** : `mobile/src/screens/LiveScreen`, `LiveMatchTimelineScreen` (nouveau), `data-service/`  
**Statut** : 🔵 À faire  
**Dépend de** : US-008 (scoring)

> En tant qu'utilisateur, je veux voir mes points provisoires s'accumuler pendant un match en cours, afin de rester engagé jusqu'au coup de sifflet final.

### Critères d'acceptation
- [ ] Pendant un match LIVE : calcul provisoire des points BASE si le score live correspond au prono
- [ ] Points affichés avec indicateur 🟡 (provisoire) dans l'écran Live et le classement de ligue
- [ ] Si le score change, les points provisoires se mettent à jour automatiquement
- [ ] Message contextuel : "Il te manque 1 but pour gagner +50 pts"
- [ ] Nouveau écran LiveMatchTimelineScreen : score en temps réel (géant) + timeline des événements (buts, cartons, minute)
- [ ] Mon prono affiché en overlay ("Mon prono : PSG 2-1 ✓ En bonne voie")
- [ ] Lien vers le classement live de la ligue depuis l'écran
- [ ] À la fin du match : points provisoires remplacés par les points définitifs (🟡 → ✅)

### Notes techniques
- Testable : pendant un match LIVE avec un prono actif, vérifier les points provisoires et la timeline
- Mise à jour via WebSocket (reconnexion automatique si coupure)

**Story points** : 5

---

### US-018 — UserStats : statistiques personnelles
**Priorité** : P3  
**Module(s)** : `mobile/src/screens/UserStatsScreen` (nouveau)  
**Statut** : 🔵 À faire  
**Dépend de** : US-013 (XP, niveau, badges), US-021 (design system)

> En tant qu'utilisateur, je veux consulter mes statistiques personnelles (% corrects, sport favori, streak, XP), afin de suivre ma progression.

### Critères d'acceptation
- [ ] Chiffres clés en haut : nb pronos / % corrects / streak actuel / niveau
- [ ] Sport favori détecté automatiquement (sport le plus pronostiqué)
- [ ] Graphique barres : points gagnés par semaine (8 dernières semaines)
- [ ] Top 3 compétitions : nb pronos + % réussite
- [ ] Barre de progression XP : niveau actuel, XP actuel / XP prochain niveau
- [ ] Accessible depuis ProfileScreen
- [ ] Endpoint `GET /gamification/stats/me` retourne toutes les données nécessaires

### Notes techniques
- Testable : ouvrir UserStats après 3+ pronos scorés → chiffres cohérents avec MyPredictions

**Story points** : 3

---

### US-019 — LeagueLeaderboard : classement dédié par ligue
**Priorité** : P3  
**Module(s)** : `mobile/src/screens/LeagueLeaderboardScreen` (nouveau)  
**Statut** : 🔵 À faire  
**Dépend de** : US-021 (design system)

> En tant qu'utilisateur, je veux un écran dédié au classement de ma ligue avec des filtres temporels, afin de suivre l'évolution des positions.

### Critères d'acceptation
- [ ] Filtres : Cette semaine / Ce mois / Total saison
- [ ] Bandeau "Classement provisoire" si matchs en cours
- [ ] Mon rang épinglé en bas si hors de la zone visible (toujours visible)
- [ ] Indicateurs de mouvement (↑ 🟢 / ↓ 🔴) par rapport à la période précédente
- [ ] Colonnes : rang, avatar/nom, points, ratio correct, mouvement
- [ ] Accessible depuis LeagueDetailScreen

### Notes techniques
- Testable : ligue avec 3+ membres → filtre "Ce mois" change les positions

**Story points** : 3

---

### US-020 — Notifications push : séquence complète
**Priorité** : P3  
**Module(s)** : `api/src/modules/` (nouveau : notifications), `mobile/src/screens/NotificationsScreen`  
**Statut** : 🔵 À faire  
**Dépend de** : US-008 (scoring), US-013 (badges)

> En tant qu'utilisateur, je veux recevoir des notifications push aux moments clés (avant les matchs, pendant, après), afin de ne jamais rater un prono et de rester engagé.

### Critères d'acceptation
- [ ] Table `notifications` en BDD (userId, type, title, body, data JSONB, read, created_at)
- [ ] Endpoint `GET /notifications?page=` : liste paginées par date, lu/non-lu
- [ ] Endpoint `POST /notifications/read-all`
- [ ] Écran NotificationsScreen : liste par date (Aujourd'hui / Hier / Plus ancien), tap → navigation vers screen concerné
- [ ] Badge rouge sur l'icône cloche (nb non lus)
- [ ] Notification push J-1, 20h : rappel matchs du lendemain à pronostiquer
- [ ] Notification push fin de match : points gagnés + breakdown court
- [ ] Notification push badge débloqué
- [ ] Icône cloche accessible depuis le header de HomeScreen

### Notes techniques
- Testable : simuler fin de match → notification créée en BDD + toast visible dans l'app

**Story points** : 8

---

### US-022 — CompetitionDetail : page dédiée d'une compétition
**Priorité** : P3  
**Module(s)** : `mobile/src/screens/CompetitionDetailScreen` (nouveau), `api/src/modules/events/`  
**Statut** : 🔵 À faire  
**Dépend de** : US-021 (design system)

> En tant qu'utilisateur, je veux consulter la page d'une compétition avec ses derniers matchs, les matchs à venir et mes stats perso sur cette compétition, afin de suivre une compétition en particulier.

### Critères d'acceptation
- [ ] Écran CompetitionDetailScreen : logo compétition + nom + confédération + période saison
- [ ] Onglets : FIXTURES (derniers résultats) / À VENIR / MES STATS
- [ ] Onglet MES STATS : nb pronos sur cette compétition, % réussite, rang dans ma ligue sur cette compétition
- [ ] Accessible depuis SportEventsScreen (tap sur une compétition) et HomeScreen
- [ ] Logo compétition affiché depuis `ds_competitions.logo_url` (fallback initiales)
- [ ] Endpoint `GET /events?competitionId=&status=` déjà existant ou à créer

### Notes techniques
- Testable : tap sur "Champions League" → CompetitionDetail avec fixtures + mes stats

**Story points** : 3

---

### US-024 — Logos compétitions et équipes (AllSportsAPI)
**Priorité** : P3  
**Module(s)** : `data-service/`, `mobile/src/components/`  
**Statut** : 🔵 À faire  
**Dépend de** : US-021 (MatchCard et LeagueCard ont déjà le champ logoUrl)

> En tant qu'utilisateur, je veux voir les logos des compétitions et les écussons des équipes dans toutes les cards de l'app, afin d'identifier visuellement les matchs et compétitions plus rapidement.

### Critères d'acceptation
- [ ] AllSportsAPI : vérifier la disponibilité de `league_logo` (met=Leagues) et `team_logo` (met=Fixtures)
- [ ] Stocker `logo_url` dans `ds_competitions` lors du sync ou de l'ajout admin
- [ ] Stocker `home_team_logo` et `away_team_logo` dans `ds_fixtures` lors de l'upsert
- [ ] MatchCard : affiche les logos équipes (Image avec fallback initiales si URL null ou erreur)
- [ ] LeagueCard / CompetitionDetail : affiche le logo de la compétition
- [ ] Pas de proxy d'images — URLs AllSports directes en v1

### Notes techniques
- Priorité non bloquante : les composants ont un fallback, l'absence de logo ne casse rien
- Testable : ouvrir un MatchCard avec des données réelles → logos des deux équipes affichés

**Story points** : 3

---

## 🔁 Retours US-001

### RETOUR-001-A — Flèche retour AdminCompetitionsScreen inopérante / mal positionnée (Android)
**Sévérité** : 🟠 Majeur  
**Module(s)** : `mobile/src/screens/AdminCompetitionsScreen.tsx`  
**Statut** : ✅ Corrigé

**Comportement observé** : La flèche `‹` en haut à gauche de l'écran ne répond pas au tap, et le bouton semble positionné trop haut (chevauchement avec la status bar Android).

**Comportement attendu** : Tap sur `‹` → retour à l'écran précédent. Bouton clairement dans la zone tappable sous la status bar.

**Cause identifiée** : `SafeAreaView` de React Native core ne gère pas le padding status bar sur Android. Le header démarre à y=0 de la SafeAreaView, mais Android ne l'inset pas automatiquement — le bouton se retrouve partiellement sous la status bar (zone non tappable). De plus `navigation.goBack()` peut échouer silencieusement si le back stack est vide à ce niveau.

**Fix proposé** :
- Remplacer `SafeAreaView` de `react-native` par celui de `react-native-safe-area-context` (déjà dans le projet via React Navigation)
- Ou ajouter `paddingTop: StatusBar.currentHeight` sur le container Android
- Vérifier que la navigation vers cet écran empile bien dans le stack (pas de `navigation.reset`)

---

### RETOUR-001-B — Recherche de compétitions sans résultats (clé API manquante)
**Sévérité** : 🔴 Critique  
**Module(s)** : `api/src/modules/admin/admin-competitions.service.ts`, `api/.env`  
**Statut** : ✅ Corrigé

**Comportement observé** : La recherche ne retourne aucun résultat quelle que soit la saisie.

**Comportement attendu** : Résultats AllSports filtrés affichés avec badges EN COURS / À VENIR.

**Cause identifiée** : Le service attend `ALLSPORTS_FOOTBALL_KEY` et `ALLSPORTS_KEY` dans l'env, mais le `.env` racine ne contient que `ALLSPORTS_API_KEY`. Les clés retournent une chaîne vide → AllSports retourne une erreur 401 ou une liste vide → la recherche renvoie `[]`.

**Fix proposé** :
- Ajouter dans `api/.env` :
  ```
  ALLSPORTS_FOOTBALL_KEY=<clé football AllSports>
  ALLSPORTS_KEY=<clé multi-sports AllSports>
  ```
- Ou renommer les variables dans `AdminCompetitionsService.apiKey()` pour matcher `ALLSPORTS_API_KEY` si une seule clé est utilisée pour tous les sports

---

### RETOUR-001-C — Dates de saison identiques (début = fin) dans les résultats de recherche
**Sévérité** : 🟠 Majeur  
**Module(s)** : `api/src/modules/admin/admin-competitions.service.ts`  
**Statut** : ✅ Corrigé

**Comportement observé** : Les résultats affichent "2026-05-17 → 2026-05-17" (début = fin = aujourd'hui).

**Comportement attendu** : Dates couvrant la vraie plage de la saison courante (ex: "2025-08 → 2026-05").

**Cause identifiée** : La requête `met=Fixtures` utilise `from: today` — seuls les matchs à partir d'aujourd'hui sont retournés. Si la compétition n'a qu'un ou quelques matchs programmés ce jour, `seasonStart` et `seasonEnd` convergent vers la même date.

**Fix** : Élargir le `from` à l'équivalent du début de saison par sport (août N-1 pour le football, octobre N-1 pour le basketball) pour couvrir les fixtures déjà joués et reconstruire la plage réelle.

---

### RETOUR-001-D — Dates de saison absentes de l'onglet Actives
**Sévérité** : 🟡 Mineur  
**Module(s)** : `mobile/src/screens/AdminCompetitionsScreen.tsx`  
**Statut** : ✅ Corrigé

**Comportement observé** : L'onglet Actives n'affiche pas les dates de début/fin de saison.

**Comportement attendu** : Chaque compétition active affiche `season_start → season_end` sous le nom, comme dans l'onglet Ajouter.

---

### RETOUR-001-E — Drapeaux pays manquants dans les résultats de recherche
**Sévérité** : 🟡 Mineur  
**Module(s)** : `mobile/src/screens/AdminCompetitionsScreen.tsx`  
**Statut** : ✅ Corrigé — drapeaux + noms FR + logos compétitions ajoutés

**Comportement observé** : Le pays s'affiche en texte brut (ex: "Germany").

**Comportement attendu** : Drapeau emoji + pays en français (ex: "🇩🇪 Allemagne").

**Notes** : Mapping statique pays → emoji drapeau + traduction FR pour les ~30 pays pertinents.

---

### RETOUR-001-F — Refonte écran Ajouter : navigation par catégories (remplace la recherche libre)
**Sévérité** : 🟠 Majeur  
**Module(s)** : `mobile/src/screens/AdminCompetitionsScreen.tsx`, `api/src/modules/admin/admin-competitions.service.ts`  
**Statut** : ✅ Corrigé

**Comportement observé** : L'onglet Ajouter propose uniquement une recherche texte libre — peu intuitif pour naviguer dans un catalogue de 500+ ligues.

**Comportement attendu** : Navigation structurée avec sections collapsibles par pays/scope + recherche libre en fallback.

### Critères réalisés
- [x] Backend : paramètre `quick=true` sur `GET /admin/competitions/search` — skip le fetch fixtures (1 appel API au lieu de N+1)
- [x] Sections collapsibles par sport : Football (9 sections pays/scope), Basketball (3), Tennis (3)
- [x] Chargement lazy par section : données chargées uniquement à l'ouverture, mises en cache
- [x] Recherche libre conservée en bas comme fallback (avec statuts EN_COURS / À_VENIR)
- [x] Changement de sport remet à zéro toutes les sections et le cache
- [x] Marquage DEJA_AJOUTEE propagé dans toutes les sections et la recherche libre simultanément

**Story points** : 5

---

### RETOUR-001-H — Icônes des compétitions non affichées (logo fallback aux initiales)
**Sévérité** : 🟡 Mineur  
**Module(s)** : `mobile/src/screens/AdminCompetitionsScreen.tsx`  
**Statut** : 🔵 Différé (non-prioritaire)

**Comportement observé** : Les logos des compétitions (champ `logoUrl` venant d'AllSports) n'apparaissent pas dans l'écran admin — le composant `CompLogo` affiche les initiales à la place.

**Cause probable** : Les images AllSports (`https://apiv2.allsportsapi.com/logo/...`) peuvent nécessiter un header `Referer` ou avoir des restrictions CORS/hotlink. À investiguer en inspectant la requête réseau sur émulateur.

**Fix proposé** : Tester si l'URL est accessible directement. Si hotlink-protected, proxifier via le data-service ou utiliser des placeholders sportifs génériques.

**Story points** : 2

---

### RETOUR-001-I — Sections tennis : Roland Garros manquant, catégorisation Grand Chelems / Masters 1000
**Sévérité** : 🟡 Mineur  
**Module(s)** : `mobile/src/screens/AdminCompetitionsScreen.tsx`, `api/src/modules/admin/admin-competitions.service.ts`  
**Statut** : 🟢 Monté en ticket → **US-025**

**Comportement observé** :
- Section "Grand Chelems (Open)" : Australian Open, US Open visibles mais Roland Garros absent (`q='open'` ne le capture pas si AllSports le nomme "Roland Garros" sans "open")
- Section "Masters" : peu ou pas de résultats pour les ATP 1000 (`q='masters'` ne capture pas Indian Wells, Miami Open, Madrid Open…)
- Section "Tous les tournois" : affiche tous les tournois y compris les petits (ATP 250, Challengers…)

**Cause probable** : Les noms AllSports pour le tennis ne suivent pas une convention uniforme. Roland Garros n'inclut pas "open", les Masters 1000 s'appellent parfois "Open" (Miami Open, Madrid Open).

**Fix proposé** :
- Investiguer les noms exacts AllSports via l'endpoint `met=Leagues&sport=tennis`
- Construire une whitelist de `league_key` pour les 4 Grand Chelems (Australian Open, Roland Garros, Wimbledon, US Open)
- Construire une whitelist de `league_key` pour les ATP 1000 (Indian Wells, Miami, Monte-Carlo, Madrid, Rome, Canada, Cincinnati, Shanghai, Paris)
- Ajouter endpoint backend `GET /admin/competitions/search?sport=TENNIS&scope=GRAND_SLAM` basé sur whitelist

**Story points** : 3

---

### RETOUR-001-G — Noms des compétitions en anglais (traduction FR différée)
**Sévérité** : 🟡 Mineur  
**Module(s)** : `api/src/modules/admin/`, `mobile/src/screens/AdminCompetitionsScreen.tsx`  
**Statut** : 🔵 Différé (post-US-002)

**Comportement observé** : Les noms proviennent d'AllSports en anglais ("Bundesliga", "Champions League" — acceptable) mais aussi des noms génériques ("Austrian Football Bundesliga" au lieu de "Bundesliga Austria").

**Comportement attendu** : Noms francisés ou normalisés pour les compétitions clés (mapping statique pour ~20 compétitions majeures).

---

## ✅ Terminés

### US-002 — AdminDashboard + point d'entrée admin
**Priorité** : P2 | **Story points** : 3 | **Terminé le** : 2026-05-18

`GET /admin/stats` (usersCount + competitionsCount). `AdminDashboardScreen` avec 2 métriques et 2 tuiles (Compétitions SUPERADMIN-only grisée pour ADMIN, Utilisateurs ADMIN+SUPERADMIN). `AdminUsersScreen` placeholder. ProfileScreen redirige vers AdminDashboard.

---

### US-025 — Tennis : whitelist Grand Chelems et Masters 1000 dans AdminCompetitionsScreen
**Priorité** : P2 | **Story points** : 3 | **Terminé le** : 2026-05-17

Whitelist statique `TENNIS_SCOPE_KEYS` côté backend (GRAND_SLAM : 8 IDs, MASTERS_1000 : 17 IDs). Paramètre `scope=` sur `GET /admin/competitions/search`. Sections mobile remplacées par "Grand Chelems" et "Masters 1000" via scope. Les tournois TERMINEE restent affichés dans les sections scope (comportement voulu). league_key vérifiés par audit API réel en session précédente.

---

### US-001 — SUPERADMIN fondation complète : rôle + reset BDD + gestion des compétitions
**Priorité** : P1 | **Story points** : 16 | **Terminé le** : 2026-05-17

Rôle `SUPERADMIN` bootstrappé, guard `RolesGuard`, script reset BDD, API CRUD compétitions, écran `AdminCompetitionsScreen` avec sections collapsibles par pays/scope, statuts EN_COURS/À_VENIR/TERMINEE dérivés de `season_end` en priorité.

Retours différés : RETOUR-001-H (logos basket/tennis → US-024), RETOUR-001-I (catégorisation tennis), RETOUR-001-G (traduction noms FR).

---

## Compteurs
- Dernier US : **US-027**
- Dernier BUG : *(aucun)*
- Derniers retours : **RETOUR-001-H**
- **US-005** : Absorbé dans US-001
- **US-023** : Absorbé dans US-002

---

## Vue d'ensemble — ordre de livraison

```
P1  US-001  SUPERADMIN : rôle + reset BDD + gestion compétitions        16pts
─────────────────────────────────────────────────────────────────────────────
P2  US-002  AdminDashboard + point d'entrée                              3pts
    US-004  Gestion utilisateurs (ADMIN + SUPERADMIN)                    8pts
    US-016  League Admin : personnalisation scoring                       5pts  ← monté de P3
    US-003  Sync calendriers au démarrage (CRITIQUE)                     8pts
    US-006  Data quality : 0 erreur live/résultats/compétitions          5pts
    US-007  BDD scoring v2 + catalogue 64 règles                         8pts
    US-015  AdminScoring : règles + paramètres globaux (SUPERADMIN)      8pts  ← monté de P3
    US-008  Pipeline scoring v2 : BASE + MULTI + PENALTY                 8pts
    US-026  MatchDetail : timeline, stats, composition                     8pts
    US-009  PredictionForm v2 : saisie directe + bonus                   8pts
    US-010  MyPredictions + ScoringBreakdown                             5pts
    US-025  Tennis : whitelist Grand Chelems + Masters 1000 (admin)       3pts
    US-021  Design System Atomic (UI refactor)                           13pts
─────────────────────────────────────────────────────────────────────────────
P3  US-011  Scoring BONUS_META                                           5pts
    US-012  Scoring BONUS_MATCH football                                  8pts
    US-013  Gamification : badges, XP, niveau                            8pts
    US-017  AdminBadges (SUPERADMIN)                                     5pts
    US-014  Live scoring provisoire                                       5pts
    US-018  UserStats                                                     3pts
    US-019  LeagueLeaderboard dédié                                       3pts
    US-020  Notifications push                                            8pts
    US-022  CompetitionDetail                                             3pts
    US-024  Logos compétitions + équipes                                 3pts
```
