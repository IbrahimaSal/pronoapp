# Backlog PronoApp

> Dernière mise à jour : 2026-11-12 — ajout des tickets FREE (plan d'action freelance)

---

## 🟣 FREE — Publication, sécurité et distribution

> Tickets issus de `dc/PLAN_ACTION_PROJETS.md`. Objectif : dépôt public présentable et application
> installable pour une prise de mission début janvier 2027. Hors périmètre produit.

| Ticket | Titre | Points | Priorité | Statut |
|---|---|---|---|---|
| [FREE-001](./FREE-001.md) | Rotation des identifiants exposés dans l'historique git | 2 | P0 | 🔵 À faire |
| [FREE-002](./FREE-002.md) | Purge de `.env` de l'historique git et nettoyage de `CLAUDE.md` | 3 | P0 | 🔵 À faire |
| [FREE-003](./FREE-003.md) | API en HTTPS sur un nom de domaine | 5 | P1 | 🔵 À faire |
| [FREE-004](./FREE-004.md) | Distribution Android : lien d'installation public et métadonnées | 2 | P2 | 🔵 À faire |
| [FREE-005](./FREE-005.md) | Démonstration iOS sur appareil personnel (sans programme payant) | 1 | P3 | 🔵 À faire |
| [FREE-006](./FREE-006.md) | Dépôt public présentable : README, captures, schéma d'architecture | 5 | P1 | 🔵 À faire |
| [FREE-007](./FREE-007.md) | Hygiène du dépôt et péremption des spécifications | 2 | P2 | 🔵 À faire |

**Ordre impératif** : FREE-001 avant FREE-002 (rotater avant de purger), et FREE-002 avant de rendre
le dépôt public (FREE-006). FREE-003 conditionne FREE-004 et FREE-005 : sans HTTPS, iOS ne charge rien.

---

## 🔀 Migration provider — juin 2026

> Passage **AllSports → football-data.org v4 (freemium)**. Sports basket + tennis **supprimés du périmètre V1**. Code mort foot supprimé (compositions, timeline live, lineups, stats détaillées, buteurs, cartons, remplacements).

| Ticket | Titre | Pts | Statut |
|---|---|---|---|
| [US-051](./US-051.md) | Reclassement backlog post-migration | 1 | ✅ Terminé (2026-06-24) |
| [US-052](./US-052.md) | Cleanup complet : suppression sports + code mort + wipe DB | 10 | ✅ Terminé (2026-06-24) |
| [US-053](./US-053.md) | Intégration provider football-data.org v4 (freemium) | 13 | 🔵 En test — validation pending |
| [US-054](./US-054.md) | Drapeaux équipes nationales : mapping TLA → ISO2 + flagcdn.com | 2 | ✅ Terminé (2026-06-24) |
| [US-055](./US-055.md) | Intégration cotes (The Odds API) + multiplicateur scoring | 5 | ✅ Terminé (2026-06-24) |
| [US-056](./US-056.md) + [US-057](./US-057.md) | Refonte cards matchs + quick predict + unification UI (ResultsScreen + SportEventsScreen + LeagueMatchdayScreen) | 6 | ✅ Code livré (2026-06-24) — vérif visuelle pending |
| [US-058](./US-058.md) | MatchDetail Screen : breakdown points + pronos de ma ligue (absorbe US-026) | 5 | ✅ Code livré (2026-06-25) — vérif visuelle pending |
| [US-059](./US-059.md) | Refonte liste compétitions (couche 1 ResultsScreen) au style admin | 2 | ✅ Code livré (2026-06-25) — vérif visuelle pending |

Provider de référence : voir skill `/football-expert`. Archive AllSports : `/sport-data-allsports-archive`.

---

## Légende des statuts

| Statut | Signification |
|---|---|
| 🔵 À faire | Pas démarré |
| 🟡 En cours | En implémentation |
| ✅ Terminé | Livré |
| ⛔ **V1-désactivé** | Code écrit puis **supprimé** lors de la migration provider. Réimplémenter from scratch si V2. |
| ❌ **Annulé V1** | Feature **abandonnée** définitivement V1 (data inexistante chez le provider freemium ou hors-périmètre). |
| 🟦 **Différé V2** | Pas livré V1, planifié V2 (ré-engagement sport ou plan payant). |
| 🔧 **À refondre** | Encore valable mais doit être réécrit avec le nouveau contexte post-migration. |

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

## 🔴 P1 — Bloquant

| Ticket | Titre | Points | Statut |
|---|---|---|---|
| [BUG-035](./BUG-035.md) | Le compte à rebours se lit comme une heure de match | 2 | ✅ En prod (web) — ⚠️ appareil |
| [US-113](./US-113.md) | Horaire à confirmer | 5 | ✅ En prod — ⚠️ appareil |
| [BUG-034](./BUG-034.md) | Horaires de match jamais mis à jour et matchs passés jamais clos | 3 | ✅ Terminé (en prod 2026-12-05) |
| [BUG-031](./BUG-031.md) | Direct limité à 3 connexions pour tout le site derrière Caddy | 2 | ✅ Terminé (en prod 2026-12-05) |
| [BUG-032](./BUG-032.md) | Le seed de l'API écrase les réglages du barème à chaque démarrage | 1 | ✅ En prod — ⚠️ revue du barème |
| [BUG-033](./BUG-033.md) | Mobile : le direct ne reçoit rien et le détail des points range tout en base | 3 | ✅ Code livré — ⚠️ appareil, distribution |
| [US-112](./US-112.md) | Tests réels des évaluateurs de scoring | 3 | ✅ Terminé (2026-12-05) |
| [US-104](./US-104.md) | Web : application installable et passe d'accessibilité | 2 | ✅ Code livré — en prod (2026-12-04) — ⚠️ installation sur appareil |
| [US-107](./US-107.md) | Web : scores en direct et reprise après la mise en veille | 3 | ✅ Code livré — en prod (2026-12-04), direct réel vérifié |
| [US-103](./US-103.md) | Web : profil, pseudo et avatar, badges | 5 | ✅ Code livré — en prod (2026-12-04) — ⚠️ parcours connecté à vérifier |
| [US-108](./US-108.md) | Web : mes pronostics et détail des points | 2 | ✅ Code livré — en prod (2026-12-04) — ⚠️ parcours connecté à vérifier |
| [BUG-030](./BUG-030.md) | Les règles d'une ligue ne se verrouillent jamais | 2 | ✅ Code livré — en prod (2026-12-04) |
| [US-111](./US-111.md) | Web : classement global et règles de la ligue | 8 | ✅ Code livré — en prod (2026-12-04) — ⚠️ parcours connecté à vérifier |
| [US-110](./US-110.md) | Web : créer une ligue et modifier ses compétitions | 5 | ✅ Code livré — en prod (2026-12-04) — ⚠️ appareil Android |
| [US-102](./US-102.md) | Web : mes ligues, rejoindre une ligue et classement | 5 | ✅ Code livré — en prod (2026-12-04) — ⚠️ parcours connecté à vérifier |
| [US-106](./US-106.md) | Web : accueil joueur et journée de ligue (prono rapide) | 5 | ✅ Code livré — en prod (2026-12-04) — ⚠️ comparaison Android |
| [BUG-029](./BUG-029.md) | Le prono rapide mobile efface les prédictions bonus | 2 | ✅ Code livré — ⚠️ vérif appareil à faire |
| [US-109](./US-109.md) | Web : prono rapide sur la carte de match (avant US-106) | 3 | ✅ Code livré — en prod (2026-12-04) — ⚠️ clavier sur téléphone |
| [US-118](./US-118.md) | Noter un match sans requêtes par pronostic (N+1) | 5 | 📋 Backlog |
| [US-120](./US-120.md) | Banc d'essai : navigation du code par LSP | 2 | 📋 Backlog — P3 |
| [US-121](./US-121.md) | Développement piloté par commandes : tickets en entrée, questions fermées seulement | 3 | 📋 Backlog |
| [US-090](./US-090.md) | Publication Google Play (fiche, confidentialité, tests, production) | 5 | 📋 Backlog — dépend US-089 |
| [US-091](./US-091.md) | Authentifier les routes d'administration du data-service | 2 | 📋 Backlog — contournement Caddy en place |
| [US-092](./US-092.md) | Tenir dans le quota de calcul Neon en production | 2 | 📋 Backlog — mesure à J+2 (2026-12-05) |
| [US-093](./US-093.md) | Retirer les restes de Firebase App Distribution du build Android | 1 | 📋 Backlog — P3 |
| [US-082](./US-082.md) | Limitation de débit des endpoints d'authentification (sécurité) | 3 | 📋 Backlog |
| [BUG-028](./BUG-028.md) | Connexion Google/Microsoft sur un compte email non vérifié (sécurité) | 2 | 📋 Backlog |
| [US-029](./US-029.md) | Presence-Aware Scheduler : sleep mode / active mode | 8 | ✅ Terminé |
| [BUG-002](./BUG-002.md) | Enum SportType non exhaustif : sports oubliés silencieusement | 2 | ✅ Terminé |
| [BUG-003](./BUG-003.md) | matchSection : matching name-based potentiellement trop large | 1 | ✅ Terminé |
| [BUG-004](./BUG-004.md) | Label relatif erroné : "Auj." affiché pour un match qui est demain | 2 | ✅ Terminé |
| [BUG-005](./BUG-005.md) | ATP/WTA indistinguables sur les écrans utilisateur (Roland Garros et Grand Chelems) | 3 | ⛔ V1-désactivé |
| [BUG-006](./BUG-006.md) | Scores manquants après delete + re-add d'une compétition (watermark stale-resolver) | 3 | ✅ Terminé |
| [BUG-007](./BUG-007.md) | Score null pour les matchs terminés 0-X (parseInt \|\| null) | 2 | ✅ Terminé |
| [BUG-008](./BUG-008.md) | backfill() global ne lowere pas le watermark | 1 | ✅ Terminé |
| [BUG-009](./BUG-009.md) | Tennis adapter : statuts terminaux non reconnus ("Walk Over", event_winner) | 1 | ⛔ V1-désactivé |
| [BUG-010](./BUG-010.md) | Tennis scores jamais ingérés (double mismatch de champs AllSports) | 2 | ⛔ V1-désactivé |
| [BUG-013](./BUG-013.md) | Scores par set tennis absents de l'API et du mobile | 3 | ⛔ V1-désactivé |
| [BUG-015](./BUG-015.md) | PATCH /admin/competitions/:id retourne 200 body vide (SyntaxError mobile) | 1 | ✅ Terminé |
| [BUG-011](./BUG-011.md) | Football logos toujours null (`home_team_logo` vs `event_home_team_logo`) | 1 | ⛔ V1-désactivé |
| [BUG-012](./BUG-012.md) | Football adapter : statuts FINISHED manquants (AET, Pen., Abandoned, Awarded) | 1 | ⛔ V1-désactivé |
| [BUG-017](./BUG-017.md) | COMPOS basket : duplicate key React (side-name-null) | 1 | ⛔ V1-désactivé |
| [BUG-018](./BUG-018.md) | FlatList : duplicate key UUID lors du scroll (NBA / LDC) | 1 | ⛔ V1-désactivé |
| [BUG-019](./BUG-019.md) | Cotes non backfillées : 0/261 fixtures ont des cotes | 3 | 🔵 À investiguer |
| [BUG-020](./BUG-020.md) | Data-service ne bascule pas SCHEDULED → LIVE | 3 | ✅ Terminé (2026-06-26) |
| [US-060](./US-060.md) | Réactivité live : WS câblé + fix gap SCHEDULED→LIVE | 5 | ✅ Code livré (2026-06-26) — vérif visuelle pending |
| [US-061](./US-061.md) | Réactivité live : WS câblé sur SportEventsScreen | 3 | ✅ Code livré (2026-06-26) — vérif visuelle pending |
| [US-062](./US-062.md) | Réactivité live : WS câblé sur ResultsScreen | 2 | ✅ Code livré (2026-06-26) — vérif visuelle pending |
| [US-063](./US-063.md) | Robustesse polling livescore : fenêtre UTC + score DB + WS detail | 3 | 🟡 En cours |
| [US-064](./US-064.md) | Affichage minute de jeu en temps réel | ? | 🔵 À cadrer |
| [BUG-001](./BUG-001.md) | Fixtures non ingérées après ajout d'une compétition | — | ✅ Résolu (2026-05-22) |

---

## 🟠 P2 — Important

> Ordre de livraison : SUPERADMIN (suite) → ADMIN → League Admin → Robustesse backend → Scoring fondation → AdminScoring → Pipeline scoring → Mobile fonctionnel → UI

| Ticket                | Titre                                                          | Points | Statut                       |
| --------------------- | -------------------------------------------------------------- | ------ | ---------------------------- |
| [US-114](./US-114.md) | Suite E2E Playwright rejouable pour le web                     | 5      | 📋 Backlog                   |
| [US-115](./US-115.md) | Suite E2E Android rejouable avec Maestro                       | 5      | 📋 Backlog                   |
| [BUG-027](./BUG-027.md) | Compteur d'essais du code de vérification non atomique (sécurité) | 1      | 📋 Backlog                   |
| [US-004](./US-004.md) | Gestion des utilisateurs (ADMIN + SUPERADMIN)                  | 8      | ✅ Terminé                    |
| [US-037](./US-037.md) | MatchDetail LIVE : compos, stats et timeline en cours de match | 8      | ⛔ V1-désactivé               |
| [US-038](./US-038.md) | Tennis LIVE : temps forts commentés par set (pointbypoint)     | 4      | ⛔ V1-désactivé               |
| [US-016](./US-016.md) | AdminLeagueRules : personnalisation scoring par ligue          | 5      | ✅ Terminé (2026-05-29)       |
| [US-040](./US-040.md) | CreateLeague Wizard + Preset Scoring (correction US-016)       | 8      | ✅ Terminé (2026-05-31)       |
| [US-006](./US-006.md) | Data quality : 0 erreur sur live, résultats et compétitions    | 5      | ✅ Terminé                    |
| [US-007](./US-007.md) | Fondation BDD scoring v2 + catalogue 64 règles                 | 8      | ✅ Terminé                    |
| [US-015](./US-015.md) | AdminScoring : règles globales et paramètres (SUPERADMIN)      | 8      | ✅ Terminé (2026-05-31)       |
| [US-008](./US-008.md) | Pipeline scoring v2 : BASE + MULTIPLIER + PENALTY              | 8      | ✅ Terminé (2026-05-29)       |
| [US-070](./US-070.md) | Écran Classement : Global / Par compétition / Ma ligue            | 3      | ✅ Terminé (2026-06-27) |
| [US-067](./US-067.md) | EventDetail : bandeau Mon prono + classement league par match     | 5   | ✅ Terminé (2026-06-26)      |
| [US-066](./US-066.md) | Matchday complet : tous matchs + points gagnés (League & Compét) | 3   | ✅ Terminé (2026-06-26)      |
| [US-026](./US-026.md) | MatchDetail : écran détail d'un match                          | 8      | 🔧 À refondre                 |
| [US-009](./US-009.md) | PredictionForm v2 : saisie directe + prédictions bonus         | 10     | ✅ Terminé (2026-05-31)       |
| [US-010](./US-010.md) | MyPredictions + ScoringBreakdown                               | 5      | ✅ Terminé (2026-05-31)       |
| [US-021](./US-021.md) | Design System Atomic : fondation composants mobile             | 13     | ✅ Terminé (2026-05-31)       |
| [US-042](./US-042.md) | UI Polish : Auth & Navigation principale                       | 8      | ✅ Terminé (2026-05-31)       |
| [US-043](./US-043.md) | UI Polish : Ligues & Matchs                                    | 8      | ✅ Terminé (2026-05-31)       |
| [US-044](./US-044.md) | UI Polish : Pronostics & Scoring                               | 8      | ✅ Terminé (2026-05-31)       |
| [US-047](./US-047.md) | Logos et drapeaux équipes dans tous les écrans                 | 4      | 🔧 À refondre                 |
| [US-048](./US-048.md) | Validation métier pronostics : cohérence inter-champs          | 8      | ✅ Terminé (2026-06-15)       |
| [US-045](./US-045.md) | Prédiction Rapide : Quick Predict inline + bottom sheet        | 5      | ✅ Terminé (2026-06-15)       |
| [US-046](./US-046.md) | Prono Approfondi : formulaire enrichi multi-sport              | 8      | ✅ Terminé (2026-06-16) |
| [US-039](./US-039.md) | Basketball MatchDetail : compos et stats par joueur            | 5      | ⛔ V1-désactivé               |
| [US-050](./US-050.md) | Premier déploiement contrôlé : pre-flight + deploy + rollback  | 5      | 🔧 À refondre                 |

---

## 🟡 P3 — Améliorations

| Ticket                  | Titre                                                             | Points | Statut                 |
| ----------------------- | ----------------------------------------------------------------- | ------ | ---------------------- |
| [US-105](./US-105.md)   | Passer les tests de l'API, du data-service et des libs de Jest à Vitest | 3 | 📋 Backlog |
| [US-116](./US-116.md)   | Suite E2E iOS sur simulateur (après US-115 et FREE-005)          | 3      | 📋 Backlog             |
| [US-094](./US-094.md)   | Connexion Microsoft sur le web                                    | 2      | 📋 Backlog — après v1 web |
| [US-095](./US-095.md)   | Lien d'invitation à une ligue avec aperçu personnalisé            | 3      | 📋 Backlog — après v1 web |
| [US-085](./US-085.md)   | Niveaux de joueur : Novice, Instinct, Flair, Clairvoyant          | 3      | 📋 Backlog              |
| [US-074](./US-074.md)   | Vérification visuelle des cas restants d'US-073                   | 1      | 📋 Backlog              |
| [US-079](./US-079.md)   | Pastille d'initiales lisible quand l'écusson manque               | 1      | 📋 Backlog              |
| [US-065](./US-065.md)   | Bouton retour unifié (BackButton atom + SVG chevron)              | 2      | ✅ Terminé (2026-06-26) |
| [US-031](./US-031.md)   | Test intégration CatchUpService (TestContainers)                  | 2      | 🔧 À refondre           |
| [US-032](./US-032.md)   | AdminActives : classification sport/section identique à Ajouter   | 3      | 🔧 À refondre           |
| [US-041](./US-041.md)   | Tennis TIMELINE : temps forts point par point (KEY_POINT)         | 3      | ⛔ V1-désactivé         |
| [US-028](./US-028.md)   | [Cadrage] Statut compétition : précision EN_COURS / TERMINEE      | 2 +    | 🔧 À refondre          |
| [BUG-016](./BUG-016.md) | Horaires matchs incorrects (fuseaux horaires)                     | ?      | 🔵 À cadrer            |
| [US-033](./US-033.md)   | MatchDetail Football : compositions et temps forts                | 5      | ⛔ V1-désactivé         |
| [BUG-014](./BUG-014.md) | Sets tennis live non persistés en DB pendant le match             | 2      | ❌ Annulé V1           |
| [US-027](./US-027.md)   | Tennis : compléter la whitelist WTA 1000                          | 1      | ❌ Annulé V1           |
| [US-011](./US-011.md)   | Scoring BONUS_META : streak, early bird, full matchday            | 5      | 🔵 À faire             |
| [US-012](./US-012.md)   | Scoring BONUS_MATCH football : buteurs et cartons                 | 8      | ❌ Annulé V1           |
| [US-013](./US-013.md)   | Gamification : badges, XP et niveau                               | 8      | ✅ Terminé (2026-06-16) |
| [US-017](./US-017.md)   | AdminBadges : gestion des badges (SUPERADMIN)                     | 5      | ✅ Terminé (2026-06-16) |
| [US-014](./US-014.md)   | Live scoring provisoire                                           | 5      | ❌ Absorbé → US-068    |
| [US-068](./US-068.md)   | Points live persistés : calcul provisoire pendant un match        | 5      | ✅ Terminé (2026-06-26) |
| [US-069](./US-069.md)   | Choisir / modifier son username                                   | 3      | ❌ Absorbé → US-071    |
| [US-071](./US-071.md)   | Paramètres : bloc Compte avec Profil éditable (pseudo + avatar)   | 3      | ✅ Terminé (2026-06-27) |
| [US-072](./US-072.md)   | Dictionnaire i18n français : termes métier + noms de nations      | 2      | 🟡 En cours            |
| [US-018](./US-018.md)   | UserStats : statistiques personnelles                             | 3      | 🔵 À faire             |
| [US-019](./US-019.md)   | LeagueLeaderboard : classement dédié par ligue                    | 3      | 🔵 À faire             |
| [US-020](./US-020.md)   | Notifications push : séquence complète                            | 8      | 🔵 À faire             |
| [US-022](./US-022.md)   | CompetitionDetail : page dédiée d'une compétition                 | 3      | 🔵 À faire             |
| [US-024](./US-024.md)   | Logos compétitions et équipes (AllSportsAPI)                      | 3      | ⛔ Absorbé → US-047     |
| [US-034](./US-034.md)   | MatchDetail : affichage vainqueur + circonstances exceptionnelles | ?      | ⛔ V1-désactivé         |
| [US-035](./US-035.md)   | MatchDetail : composition tactique avec schéma de terrain/parquet | ?      | ❌ Annulé V1           |
| [US-036](./US-036.md)   | MatchDetail Basket : statistiques individuelles des joueurs       | ?      | ❌ Annulé V1           |

---

## ✅ Terminés

| Ticket | Titre | Points | Terminé le |
|---|---|---|---|
| [US-101](./US-101.md) | Web : compétitions, détail d'un match et pronostic — dérogation, 44 px et focus non mesurés | 5 | 2026-12-04 |
| [US-100](./US-100.md) | Web : session sécurisée et connexion email et Google — dérogation, fenêtre Google fermée non vérifiée | 5 | 2026-12-04 |
| [US-099](./US-099.md) | Socle web MatchFlair : app Next.js, thème, gabarit et mise en ligne | 5 | 2026-12-04 |
| [US-098](./US-098.md) | Libs partagées web et mobile : types, i18n, formats | 3 | 2026-12-04 |
| [US-097](./US-097.md) | Skill `/web-impl` : couche web Next.js de `/implement` | 2 | 2026-12-04 |
| [US-096](./US-096.md) | Passer l'instance de production en t3.small (crédits CPU standard) | 1 | 2026-12-04 |
| [US-119](./US-119.md) | Démarrer le data-service sans couper le direct (DETTE-001) | 3 | 2026-12-06 |
| [US-117](./US-117.md) | Masquage des pronostics d'autrui verrouillé par un test e2e | 2 | 2026-12-06 |
| [US-087](./US-087.md) | Déploiement continu (API, data-service, web) : OIDC, tests avant image, secrets mobiles | 5 | 2026-12-06 |
| [US-089](./US-089.md) | Application en configuration de production — dérogation, workflow CI reporté à US-087 | 3 | 2026-12-03 |
| [US-088](./US-088.md) | Base Neon en production : baseline et rattrapage des données — aucun rattrapage nécessaire | 2 | 2026-12-03 |
| [US-086](./US-086.md) | Serveur de production : HTTPS, Redis, API et data-service sur AWS | 5 | 2026-12-03 |
| [US-084](./US-084.md) | Icône et logo MatchFlair — dérogation, iOS reporté | 3 | 2026-12-01 |
| [US-083](./US-083.md) | Nom d'application MatchFlair — dérogation, tiroir d'applications non vérifié | 2 | 2026-12-01 |
| [US-081](./US-081.md) | Vérification de l'email par code à l'inscription — dérogation, sécurité : 4 points ouverts | 5 | 2026-12-01 |
| [US-078](./US-078.md) | Basculement automatique vers la nouvelle saison | 5 | 2026-12-01 |
| [BUG-026](./BUG-026.md) | Libellés et affichages incohérents (création de ligue, saisons admin, déconnexion Google) | 2 | 2026-12-01 |
| [BUG-025](./BUG-025.md) | Le démarrage des conteneurs peut supprimer des tables en production — baseline Neon au déploiement | 2 | 2026-12-01 |
| [US-080](./US-080.md) | Connexion et inscription par email sur un écran unique — dérogation, revérif. avec US-081 | 5 | 2026-12-01 |
| [BUG-024](./BUG-024.md) | Hors connexion, retour forcé à l'écran d'accueil auth toutes les 30 s — dérogation, revérif. avec l'écran unique | 2 | 2026-12-01 |
| [US-077](./US-077.md) | Saison remplacée masquée de la liste des compétitions | 3 | 2026-12-01 |
| [BUG-023](./BUG-023.md) | Matchs de la 1re journée manquants (fenêtre de backfill trop tardive) — rattrapage Neon au déploiement | 2 | 2026-12-01 |
| [US-076](./US-076.md) | Compte à rebours lisible et heure du coup d'envoi (matchs à venir) | 2 | 2026-12-01 |
| [BUG-022](./BUG-022.md) | Clubs affichés avec un drapeau de pays (collision TLA / code FIFA) — rattrapage Neon au déploiement | 3 | 2026-12-01 |
| [US-075](./US-075.md) | Écussons de club affichés en entier (cartes + détail match) | 2 | 2026-12-01 |
| [US-073](./US-073.md) | Libellé « Pas de prono » et alignement de l'onglet Profil (dérogation : 3 cas non vérifiés → US-074) | 1 | 2026-12-01 |
| [US-053](./US-053.md) | Intégration provider football-data.org v4 (freemium) | 13 | 2026-06-24 |
| [US-001](./US-001.md) | SUPERADMIN fondation complète | 16 | 2026-05-17 |
| [US-025](./US-025.md) | Tennis : whitelist Grand Chelems et Masters 1000 | 3 | 2026-05-17 |
| [US-002](./US-002.md) | AdminDashboard + point d'entrée admin | 3 | 2026-05-18 |
| [US-003](./US-003.md) | Synchronisation des calendriers au démarrage | 8 | 2026-05-18 |
| [US-030](./US-030.md) | CatchUpService : fix limite 15j AllSports (chunks 14j) | 3 | 2026-05-22 |
| [US-031](./US-031.md) | Test intégration CatchUpService (DB locale) | 2 | 2026-05-22 |
| [US-032](./US-032.md) | AdminActives : classification sport/section identique à Ajouter | 3 | 2026-05-22 |
| [US-029](./US-029.md) | Presence-Aware Scheduler : sleep mode / active mode | 8 | 2026-05-23 |
| [BUG-006](./BUG-006.md) | Scores manquants après delete + re-add (watermark stale-resolver) | 3 | 2026-05-23 |
| [BUG-007](./BUG-007.md) | Score null pour les matchs 0-X (parseInt \|\| null) | 2 | 2026-05-23 |
| [BUG-008](./BUG-008.md) | backfill() global ne lowere pas le watermark | 1 | 2026-05-23 |
| [BUG-009](./BUG-009.md) | Tennis adapter : statuts terminaux non reconnus ("Walk Over", event_winner) | 1 | 2026-05-24 |
| [BUG-012](./BUG-012.md) | Football adapter : statuts FINISHED manquants (AET, Pen., Abandoned, Awarded) | 1 | 2026-05-24 |
| [BUG-010](./BUG-010.md) | Tennis scores jamais ingérés (double mismatch de champs AllSports) | 2 | 2026-05-24 |
| [BUG-013](./BUG-013.md) | Scores par set tennis absents de l'API et du mobile | 3 | 2026-05-24 |
| [BUG-011](./BUG-011.md) | Football logos toujours null (`home_team_logo` vs `event_home_team_logo`) | 1 | 2026-05-24 |
| [BUG-002](./BUG-002.md) | Enum SportType non exhaustif : sports oubliés silencieusement | 2 | 2026-05-24 |
| [BUG-003](./BUG-003.md) | matchSection : matching name-based potentiellement trop large | 1 | 2026-05-25 |
| [BUG-004](./BUG-004.md) | Label relatif erroné : "Auj." affiché pour un match qui est demain | 2 | 2026-05-25 |
| [BUG-005](./BUG-005.md) | ATP/WTA indistinguables sur les écrans utilisateur (Roland Garros et Grand Chelems) | 3 | 2026-05-25 |
| [US-004](./US-004.md) | Gestion des utilisateurs (ADMIN + SUPERADMIN) | 8 | 2026-05-25 |
| [BUG-015](./BUG-015.md) | PATCH /admin/competitions/:id retourne 200 body vide (SyntaxError mobile) | 1 | 2026-05-25 |
| [US-006](./US-006.md) | Data quality : 0 erreur sur live, résultats et compétitions | 5 | 2026-05-25 |
| [US-007](./US-007.md) | Fondation BDD scoring v2 + catalogue 64 règles | 8 | 2026-05-25 |
| [US-026](./US-026.md) | MatchDetail : écran détail d'un match | 8 | 2026-05-25 |
| [US-033](./US-033.md) | MatchDetail : migration JSONB + compositions football | 5 | 2026-05-26 |
| [BUG-017](./BUG-017.md) | COMPOS basket : duplicate key React (side-name-null) | 1 | 2026-05-27 |
| [BUG-018](./BUG-018.md) | FlatList : duplicate key UUID lors du scroll (NBA / LDC) | 1 | 2026-05-27 |
| [US-037](./US-037.md) | MatchDetail LIVE : compos, stats et timeline en cours de match | 8 | 2026-05-28 |
| [US-040](./US-040.md) | CreateLeague Wizard + Preset Scoring (correction US-016) | 8 | 2026-05-31 |
| [US-048](./US-048.md) | Validation métier pronostics : cohérence inter-champs | 8 | 2026-06-15 |
| [US-017](./US-017.md) | AdminBadges : gestion des badges (SUPERADMIN) | 5 | 2026-06-16 |
| [US-065](./US-065.md) | Bouton retour unifié (BackButton atom + SVG chevron) | 2 | 2026-06-26 |
| [US-067](./US-067.md) | EventDetail : bandeau Mon prono + classement league par match | 5 | 2026-06-26 |
| [US-066](./US-066.md) | Matchday complet : tous matchs + points gagnés + scoring auto | 3 | 2026-06-26 |
| [US-051](./US-051.md) | Reclassement backlog post-migration (28 tickets reclassés) | 1 | 2026-06-24 |

---

## Retours

| Fichier | Contenu |
|---|---|
| [RETOURS-001](./RETOURS-001.md) | Retours A à I sur US-001 (AdminCompetitionsScreen) |

---

## Compteurs
- Dernier US : **US-121** (US-121 développement piloté par commandes, 2026-12-06 ; US-117 masquage des pronos, US-118 N+1 de la notation, US-119 DETTE-001, US-120 banc d'essai LSP, 2026-12-06 ; US-114 E2E web Playwright, US-115 E2E Android Maestro, US-116 E2E iOS, 2026-12-06 ; US-102 à US-104 et US-106 à US-111 rédigés et livrés le 2026-12-04 ; US-110 créer une ligue web, US-111 règles et classement global web réservés par le découpage d'US-102 ; US-102 à US-104 réservés aux écrans web, plan du 2026-12-04 ; US-106 accueil web et journée de ligue (rédigé), US-107 live web, US-108 Mes pronostics web réservés par le découpage d'US-101 ; US-109 prono rapide web ; US-102 à redécouper à sa rédaction, journée de ligue passée dans US-106)
- Dernier BUG : **BUG-035**
- Tickets FREE : **FREE-001 à FREE-007** (hors produit)
- Derniers retours : **RETOUR-001-H**
- **US-005** : Absorbé dans US-001
- **US-023** : Absorbé dans US-002
- **US-049** : numéro sauté (numérotation historique)

---

## Vue d'ensemble — ordre de livraison

```
P1  US-001  SUPERADMIN : rôle + reset BDD + gestion compétitions        16pts  ✅
─────────────────────────────────────────────────────────────────────────────
P2  US-002  AdminDashboard + point d'entrée                              3pts   ✅
    US-004  Gestion utilisateurs (ADMIN + SUPERADMIN)                    8pts
    US-016  League Admin : personnalisation scoring                       5pts  ← monté de P3
    US-003  Sync calendriers au démarrage (CRITIQUE)                     8pts   ✅
    US-006  Data quality : 0 erreur live/résultats/compétitions          5pts
    US-007  BDD scoring v2 + catalogue 64 règles                         8pts
    US-015  AdminScoring : règles + paramètres globaux (SUPERADMIN)      8pts  ← monté de P3
    US-008  Pipeline scoring v2 : BASE + MULTI + PENALTY                 8pts
    US-026  MatchDetail : timeline, stats, composition                     8pts
    US-009  PredictionForm v2 : saisie directe + bonus                   8pts
    US-010  MyPredictions + ScoringBreakdown                             5pts
    US-025  Tennis : whitelist Grand Chelems + Masters 1000 (admin)       3pts   ✅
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
