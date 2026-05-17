# PronoApp — Système de Scoring Complet v2 + Écrans Admin

> **Date :** 2026-05-16  
> **Statut :** Spécification — à valider  
> **Périmètre :** Catalogue complet des règles de scoring · Écrans admin paramétrage · Schémas BDD

---

## Table des matières

1. [Catalogue complet des règles de scoring](#1-catalogue-complet-des-règles)
2. [Schéma BDD étendu](#2-schéma-bdd-étendu)
3. [Prédictions étendues — nouveaux champs de saisie](#3-prédictions-étendues)
4. [Calcul du score — séquence complète](#4-calcul-du-score)
5. [Écrans Admin — paramétrage scoring](#5-écrans-admin-paramétrage)
6. [Impact sur les composants existants](#6-impact-sur-les-composants)

---

## 1. Catalogue complet des règles de scoring

### Philosophie du catalogue

Chaque règle est une ligne en base (`scoring_rules`). Elle a un **évaluateur** (code qui la calcule), des **points par défaut**, et peut être **activée/désactivée et ajustée** par l'admin d'une ligue ou le SUPERADMIN globalement.

Les règles sont groupées en **5 catégories** :

| Catégorie | Couleur UI | Description |
|---|---|---|
| `BASE` | 🔵 Bleu | Points fondamentaux — pronostic du score |
| `BONUS_MATCH` | 🟢 Vert | Bonus sur événements du match (buteurs, cartons…) |
| `BONUS_META` | 🟠 Orange | Bonus comportementaux (streak, early bird…) |
| `MULTIPLIER` | 🟡 Jaune | Multiplicateurs appliqués sur le total BASE |
| `PENALTY` | 🔴 Rouge | Malus |

---

### 1.1 Règles BASE — Football

> Points fondamentaux sur le score prédit. Calculés à la fin du match uniquement.

| Clé | Label | Pts défaut | Description détaillée | Évaluateur |
|---|---|---|---|---|
| `football_correct_winner` | Vainqueur correct | **30** | L'équipe prédite gagnante a gagné, OU nul prédit = nul réel | `correct_winner` |
| `football_exact_score` | Score exact | **50** | Score domicile ET extérieur identiques au résultat | `exact_score` |
| `football_correct_goal_diff` | Écart exact | **25** | La différence de buts prédite = différence réelle (ex: +2 = +2, peu importe le score) | `exact_goal_diff` |
| `football_btts` | Les deux équipes marquent | **15** | Both Teams To Score — les deux équipes marquent au moins 1 but | `btts` |
| `football_over_2_5` | Plus de 2.5 buts | **15** | Total buts du match > 2 | `over_x_goals` |
| `football_under_2_5` | Moins de 2.5 buts | **15** | Total buts du match ≤ 2 | `under_x_goals` |
| `football_correct_ht_winner` | Vainqueur mi-temps | **20** | L'équipe menant à la mi-temps correspond au prono mi-temps | `correct_ht_winner` |
| `football_exact_ht_score` | Score mi-temps exact | **35** | Score exact à la mi-temps | `exact_ht_score` |

**Note :** `over_2_5` et `under_2_5` sont exclusifs (activé l'un OU l'autre selon la règle configurée par la ligue).

---

### 1.2 Règles BASE — Basketball

| Clé | Label | Pts défaut | Description | Évaluateur |
|---|---|---|---|---|
| `basketball_correct_winner` | Vainqueur correct | **30** | Bonne équipe gagnante | `correct_winner` |
| `basketball_exact_score` | Score exact (±0) | **60** | Les deux scores exacts | `exact_score` |
| `basketball_near_score_3` | Score proche (±3 pts) | **40** | Chaque score à ±3 points du réel | `near_score` |
| `basketball_exact_margin` | Écart exact | **30** | Différence de points prédite = différence réelle | `exact_goal_diff` |
| `basketball_margin_10` | Écart dans ±10 pts | **20** | Écart prédit dans les ±10 pts de l'écart réel | `margin_range` |
| `basketball_correct_ot` | Prolongation correcte | **25** | Prédit qu'il y aura prolongation et c'est le cas | `correct_ot` |

---

### 1.3 Règles BASE — Tennis

| Clé | Label | Pts défaut | Description | Évaluateur |
|---|---|---|---|---|
| `tennis_correct_winner` | Vainqueur correct | **30** | Le bon joueur gagne | `correct_winner` |
| `tennis_correct_sets_ratio` | Score en sets correct | **40** | Ex: 2-0 prédit = 2-0 réel (peu importe le détail) | `correct_sets_ratio` |
| `tennis_exact_set_count` | Nombre de sets exact | **20** | Nombre total de sets joués identique | `exact_set_count` |
| `tennis_exact_set_score` | Score de chaque set exact | **50** | Chaque set prédit exactement (6-4, 7-5…) | `exact_set_score` |
| `tennis_correct_tiebreak` | Tie-break prédit | **20** | Prédit qu'un set se jouera en tie-break et c'est le cas | `correct_tiebreak` |

---

### 1.4 Règles BONUS_MATCH — Football (événements en cours de match)

> Ces règles nécessitent des **prédictions supplémentaires** saisies dans le formulaire de prono. Elles sont évaluées à partir des `ds_fixture_events`.

#### 1.4.1 Buteurs

| Clé | Label | Pts défaut | Description | Évaluateur |
|---|---|---|---|---|
| `football_first_scorer` | Premier buteur | **40** | Le joueur prédit marque le 1er but du match | `first_scorer` |
| `football_last_scorer` | Dernier buteur | **35** | Le joueur prédit marque le dernier but du match | `last_scorer` |
| `football_anytime_scorer` | Buteur dans le match | **20** | Le joueur prédit marque à n'importe quel moment | `anytime_scorer` |
| `football_scorer_count` | Nombre de buteurs exact | **20** | Nombre de joueurs différents ayant marqué = prédit | `scorer_count` |
| `football_brace` | Doublé prédit | **45** | Le joueur prédit marque 2 buts ou plus dans le match | `brace_scorer` |
| `football_hattrick` | Triplé prédit | **80** | Le joueur prédit marque 3 buts ou plus | `hattrick_scorer` |

**Limite de saisie :** Le joueur peut prédire jusqu'à **3 buteurs** par match (1er buteur + 2 "anytime"). Ces prédictions sont optionnelles — le formulaire les propose en section distincte.

**Source de données :** `ds_fixture_events` WHERE `type IN ('GOAL', 'PENALTY_GOAL')` — les CSC (`OWN_GOAL`) ne comptent pas pour le buteur adverse.

---

#### 1.4.2 Cartons

| Clé | Label | Pts défaut | Description | Évaluateur |
|---|---|---|---|---|
| `football_red_card_match` | Carton rouge dans le match | **25** | Prédit qu'au moins un carton rouge sera distribué (peu importe l'équipe) | `red_card_any` |
| `football_red_card_team` | Carton rouge équipe précise | **35** | Prédit qu'une équipe spécifique reçoit un carton rouge | `red_card_team` |
| `football_yellow_count_5plus` | 5+ cartons jaunes | **20** | Match physique — au moins 5 cartons jaunes distribués | `yellow_count_range` |
| `football_player_carded` | Joueur sanctionné | **30** | Un joueur précis reçoit au moins un carton (jaune ou rouge) | `player_carded` |

**Source de données :** `ds_fixture_events` WHERE `type IN ('YELLOW_CARD', 'RED_CARD')`.

---

#### 1.4.3 Autres événements football

| Clé | Label | Pts défaut | Description | Évaluateur |
|---|---|---|---|---|
| `football_penalty_scored` | Penalty transformé | **25** | Au moins un penalty est tiré et converti dans le match | `penalty_scored` |
| `football_penalty_missed` | Penalty raté | **30** | Au moins un penalty est raté ou arrêté | `penalty_missed` |
| `football_own_goal` | But contre son camp | **35** | Au moins un CSC dans le match | `own_goal` |
| `football_clean_sheet_home` | Clean sheet domicile | **20** | L'équipe à domicile ne prend aucun but | `clean_sheet` |
| `football_clean_sheet_away` | Clean sheet extérieur | **25** | L'équipe visiteuse ne prend aucun but (plus rare) | `clean_sheet` |
| `football_comeback` | Retournement de situation | **50** | L'équipe était menée mais remporte le match | `comeback` |
| `football_draw_after_lead` | Nul après avoir mené | **40** | L'équipe prédite pour gagner mène puis concède le nul | `draw_after_lead` |
| `football_minute_first_goal` | Tranche horaire 1er but | **30** | Prédit dans quelle tranche de 15 min tombe le 1er but | `first_goal_window` |

**Tranches pour `first_goal_window` :**
```
0-15' · 16-30' · 31-45' · 46-60' · 61-75' · 76-90' · Pas de but
```

---

#### 1.4.4 Bonus match Basketball

| Clé | Label | Pts défaut | Description | Évaluateur |
|---|---|---|---|---|
| `basketball_top_scorer` | Meilleur marqueur | **35** | Joueur prédit avec le plus de points dans le match | `top_scorer` |
| `basketball_overtime` | Prolongation | **25** | Le match se joue en overtime | `overtime` |
| `basketball_blowout` | Victoire écrasante | **20** | Écart de 20+ points, prédit avant | `blowout` |

---

#### 1.4.5 Bonus match Tennis

| Clé | Label | Pts défaut | Description | Évaluateur |
|---|---|---|---|---|
| `tennis_bagel` | Bagel (6-0) | **40** | Un set se termine 6-0 dans le match | `bagel` |
| `tennis_early_retirement` | Abandon | **20** | Un joueur abandonne pendant le match | `retirement` |
| `tennis_match_duration_range` | Durée du match | **25** | La durée totale tombe dans une tranche prédite | `duration_range` |

---

### 1.5 Règles BONUS_META — comportementaux

> Ces règles ne concernent pas le contenu du prono mais le comportement du joueur. Elles s'appliquent automatiquement.

| Clé | Label | Pts défaut | Déclencheur | Évaluateur |
|---|---|---|---|---|
| `meta_early_bird_72h` | Early Bird +72h | **20** | Prono soumis > 72h avant le match | `early_bird` |
| `meta_early_bird_24h` | Early Bird +24h | **10** | Prono soumis entre 24h et 72h avant le match | `early_bird` |
| `meta_early_bird_1h` | Early Bird +1h | **5** | Prono soumis entre 1h et 24h avant le match | `early_bird` |
| `meta_streak_3` | Série de 3 🔥 | **15** | 3 pronos corrects consécutifs (vainqueur au minimum) | `streak` |
| `meta_streak_5` | Série de 5 🔥🔥 | **30** | 5 pronos corrects consécutifs | `streak` |
| `meta_streak_10` | Série de 10 🔥🔥🔥 | **75** | 10 pronos corrects consécutifs | `streak` |
| `meta_streak_20` | Série légendaire 💥 | **200** | 20 pronos corrects consécutifs | `streak` |
| `meta_full_matchday` | Journée complète | **25** | Tous les matchs d'une journée de compétition pronostiqués (min 3) | `full_matchday` |
| `meta_full_day` | Journée totale | **30** | Tous les matchs du jour (toutes compétitions) pronostiqués | `full_day` |
| `meta_first_prediction_comp` | Baptême de compétition | **10** | Premier prono sur une compétition donnée | `first_prediction` |
| `meta_upset_predicted` | Prédiction choc | **40** | Vainqueur correct avec cote > 3.0 | `upset` |
| `meta_jackpot` | Jackpot 💎 | **100** | Score exact avec cote outsider > 5.0 | `jackpot` |

**Règle streak :** Cross-sports, cross-compétitions. Un seul prono incorrect remet le streak à 0.
**Règle full_matchday :** Par ronde de compétition (ex: "J28 Ligue 1"). Min 3 matchs dans la ronde.

---

### 1.6 Règles MULTIPLIER

> Appliqués sur la somme des points BASE uniquement. Pas sur les BONUS_META.

| Clé | Label | Déclencheur | Multiplicateur |
|---|---|---|---|
| `multiplier_odds_favorite` | Favori écrasant | Cote prédite < 1.30 | **× 0.8** |
| `multiplier_odds_slight_fav` | Léger favori | Cote 1.30 – 1.60 | **× 1.0** |
| `multiplier_odds_balanced` | Match équilibré | Cote 1.61 – 2.20 | **× 1.3** |
| `multiplier_odds_outsider` | Outsider | Cote 2.21 – 3.00 | **× 1.6** |
| `multiplier_odds_big_upset` | Gros coup | Cote 3.01 – 5.00 | **× 2.0** |
| `multiplier_odds_miracle` | Miracle | Cote > 5.00 | **× 2.5** |
| `multiplier_draw` | Nul prédit | N/A — nul | **× 1.4** |

**Formule de calcul :**
```
total = (Σ points_BASE × multiplicateur_cote) + Σ points_BONUS_MATCH + Σ points_BONUS_META − Σ malus
```

---

### 1.7 Règles PENALTY

| Clé | Label | Pts défaut | Déclencheur |
|---|---|---|---|
| `penalty_exact_opposite` | Score inversé | **−15** | Score exact mais équipes inversées (ex: prédit 2-0, réel 0-2) |
| `penalty_wrong_5_goals` | Grosse erreur | **−10** | Mauvais vainqueur ET écart de 5+ buts |
| `penalty_no_prediction` | Forfait *(optionnel)* | **−5** | Aucun prono soumis pour un match de sa ligue *(activable par l'admin)* |

**Règle absolue :** Le total de points d'un joueur ne peut jamais descendre sous 0.

---

### 1.8 Récapitulatif — nombre de règles

| Catégorie | Football | Basketball | Tennis | Cross-sport |
|---|---|---|---|---|
| BASE | 8 | 6 | 5 | — |
| BONUS_MATCH | 18 | 3 | 3 | — |
| BONUS_META | — | — | — | 11 |
| MULTIPLIER | — | — | — | 7 |
| PENALTY | — | — | — | 3 |
| **Total** | **26** | **9** | **8** | **21** |
| **Grand total** | | | | **64 règles** |

---

## 2. Schéma BDD étendu

### 2.1 Table `scoring_rules` — colonnes supplémentaires

```sql
scoring_rules
  id                UUID PK
  sport_slug        VARCHAR(20)      -- null = cross-sport
  category          ENUM('BASE','BONUS_MATCH','BONUS_META','MULTIPLIER','PENALTY')
  key               VARCHAR(50) UNIQUE NOT NULL
  label             VARCHAR(100) NOT NULL
  description       TEXT             -- affiché dans l'UI admin
  default_points    INTEGER NOT NULL -- valeur éditable par SUPERADMIN
  min_points        INTEGER NOT NULL -- borne basse de personnalisation (ex: 5)
  max_points        INTEGER NOT NULL -- borne haute (ex: 200)
  evaluator         VARCHAR(50) NOT NULL
  evaluator_config  JSONB            -- paramètres de l'évaluateur (ex: {threshold: 2.5})
  requires_input    BOOLEAN DEFAULT false  -- nécessite une saisie dans le formulaire prono
  input_type        VARCHAR(30)      -- 'player_name' | 'team' | 'boolean' | 'time_window'
  is_enabled        BOOLEAN DEFAULT true   -- SUPERADMIN peut désactiver globalement
  is_default        BOOLEAN DEFAULT true   -- actif par défaut dans les nouvelles ligues
  display_order     INTEGER          -- ordre d'affichage dans l'UI admin
  created_at        TIMESTAMPTZ
```

### 2.2 Table `league_rules` — colonnes supplémentaires

```sql
league_rules
  id           UUID PK
  league_id    UUID FK → leagues.id CASCADE DELETE
  rule_id      UUID FK → scoring_rules.id
  points       INTEGER NOT NULL    -- override de default_points
  is_active    BOOLEAN DEFAULT true
  created_at   TIMESTAMPTZ
  updated_at   TIMESTAMPTZ
  UNIQUE(league_id, rule_id)
```

### 2.3 Table `predictions` — champs supplémentaires pour les bonus match

```sql
predictions
  -- champs existants...
  prediction          JSONB NOT NULL  -- étendu (voir 3.1)
  bonus_predictions   JSONB           -- prédictions bonus (buteurs, cartons, etc.)
  
  -- Nouveau : snapshot des cotes au moment de la soumission
  odds_home           DECIMAL(5,2)
  odds_draw           DECIMAL(5,2)
  odds_away           DECIMAL(5,2)
  odds_multiplier     DECIMAL(4,2)   -- calculé et stocké à la soumission
  submitted_at        TIMESTAMPTZ    -- pour early bird (peut différer de created_at si upsert)
  
  -- Scoring détaillé
  points_base         INTEGER DEFAULT 0
  points_bonus_match  INTEGER DEFAULT 0
  points_bonus_meta   INTEGER DEFAULT 0
  points_multiplier   DECIMAL(4,2) DEFAULT 1.0
  points_penalty      INTEGER DEFAULT 0
  points_earned       INTEGER        -- total final calculé
  breakdown           JSONB          -- détail règle par règle
  scoring_status      ENUM('PENDING','SCORED','SKIPPED') DEFAULT 'PENDING'
```

### 2.4 Table `global_settings` — nouveaux paramètres éditables par SUPERADMIN

```sql
global_settings
  id          UUID PK
  key         VARCHAR(100) UNIQUE NOT NULL
  value       JSONB NOT NULL
  label       VARCHAR(200)         -- libellé affiché dans l'UI admin
  description TEXT
  category    VARCHAR(50)          -- 'scoring' | 'game' | 'limits' | 'features'
  value_type  VARCHAR(20)          -- 'integer' | 'boolean' | 'decimal' | 'select'
  min_value   JSONB                -- pour validation
  max_value   JSONB
  options     JSONB                -- pour type 'select'
  is_public   BOOLEAN DEFAULT false -- accessible via API publique ?
  updated_at  TIMESTAMPTZ
  updated_by  UUID FK → users.id
```

**Paramètres globaux initiaux à seeder :**

| Clé | Valeur défaut | Catégorie | Description |
|---|---|---|---|
| `scoring.streak_reset_on_miss` | `true` | scoring | Le streak se remet à 0 sur un mauvais prono |
| `scoring.streak_cross_sport` | `true` | scoring | Le streak est cross-sports |
| `scoring.odds_multiplier_enabled` | `true` | scoring | Activer les multiplicateurs de cote |
| `scoring.early_bird_enabled` | `true` | scoring | Activer les bonus Early Bird |
| `scoring.penalty_enabled` | `true` | scoring | Activer les malus |
| `scoring.points_floor` | `0` | scoring | Score minimum d'un joueur (jamais négatif) |
| `game.max_scorers_predicted` | `3` | game | Nombre max de buteurs prédictibles par match |
| `game.max_leagues_per_user` | `10` | game | Ligues max par utilisateur |
| `game.prediction_close_minutes` | `5` | game | Fermeture des pronos X minutes avant le match |
| `game.live_scoring_enabled` | `true` | game | Afficher les points provisoires en cours de match |
| `limits.max_members_per_league` | `50` | limits | Membres max par ligue (valeur globale) |
| `features.buteurs_enabled` | `true` | features | Module prédiction buteurs actif |
| `features.cartons_enabled` | `true` | features | Module prédiction cartons actif |
| `features.notifications_enabled` | `true` | features | Push notifications actives |

---

## 3. Prédictions étendues — nouveaux champs de saisie

### 3.1 Structure JSON `prediction` et `bonus_predictions`

**Football — prediction (existant étendu) :**
```json
{
  "homeScore": 2,
  "awayScore": 1,
  "htHomeScore": 1,
  "htAwayScore": 0,
  "overUnder": "over",
  "btts": true
}
```

**Football — bonus_predictions (nouveau) :**
```json
{
  "firstScorer": {
    "playerId": "uuid-or-null",
    "playerName": "Mbappé",
    "teamSide": "home"
  },
  "anytimeScorers": [
    { "playerName": "Müller", "teamSide": "away" },
    { "playerName": "Dembélé", "teamSide": "home" }
  ],
  "redCardMatch": true,
  "redCardTeam": "away",
  "yellowCount5Plus": false,
  "penaltyInMatch": true,
  "ownGoal": false,
  "firstGoalWindow": "0-15",
  "playerCarded": {
    "playerName": "Casemiro",
    "teamSide": "away"
  }
}
```

> **Note implémentation :** Les noms de joueurs sont saisis librement (pas de lookup obligatoire en v1). La correspondance est faite à l'évaluation en normalisant la chaîne (trim, lowercase, accent removal). En v2, on peut brancher une API de roster.

---

### 3.2 Formulaire PredictionForm — nouvelles sections

Le formulaire est découpé en **3 sections pliables** :

```
──────────────────────────────────────────
SECTION 1 — SCORE  [obligatoire]
──────────────────────────────────────────
  [PSG]  ┌──┐ – ┌──┐  [Bayern]
         │ 2│   │ 1│
         └──┘   └──┘

  Mi-temps (optionnel) :
  ┌──┐ – ┌──┐
  │ 1│   │ 0│
  └──┘   └──┘

──────────────────────────────────────────
SECTION 2 — PRÉDICTIONS BONUS  [optionnel, collapse par défaut]
  ▼ Prédictions avancées  (+jusqu'à 285 pts potentiels)
──────────────────────────────────────────
  🎯 1er buteur
     [Saisir un nom de joueur]  [Domicile ▼]

  ⚽ Buteur dans le match (max 2)
     [Joueur 1]  [Extérieur ▼]    [× supprimer]
     [+ Ajouter un buteur]

  🟥 Carton rouge dans le match
     ○ Non  ● Oui (quelle équipe ?)  [Domicile ▼]

  ⏱ 1er but — tranche horaire
     ○ 0-15'  ○ 16-30'  ● 31-45'  ○ 46-60'  ○ 61-75'  ○ 76-90'

  ⚡ Penalty dans le match    [Toggle ON/OFF]
  🔄 But contre son camp      [Toggle ON/OFF]

──────────────────────────────────────────
SECTION 3 — RÉCAPITULATIF POINTS  [live, mis à jour en temps réel]
──────────────────────────────────────────
  Score exact             → jusqu'à  50 pts
  Vainqueur               → jusqu'à  30 pts
  Écart exact             → jusqu'à  25 pts
  1er buteur              → jusqu'à  40 pts
  Buteur du match ×2      → jusqu'à  40 pts
  Carton rouge            → jusqu'à  35 pts
  ──────────────────────────────────────
  Sous-total              →         220 pts
  × Multiplicateur cote Bayern (×2.0)
  ──────────────────────────────────────
  MAX ESTIMÉ              →        ~440 pts ⚡
  (Early Bird +10 pts si soumis maintenant)

  [      ✓  SOUMETTRE MON PRONO     ]
```

---

## 4. Calcul du score — séquence complète

```
POST /events/:id/score  (déclenché après LIVE → FINISHED)

1. Charger le fixture (status = FINISHED, enriched_at NOT NULL)
2. Charger les ds_fixture_events (buts, cartons, penalty…)
3. Charger tous les pronos du fixture
4. Pour chaque pronostic :

   a. Charger les règles actives pour cette ligue
      (scoring_rules JOIN league_rules, fallback sur default_points)

   b. Charger les paramètres globaux (global_settings)

   c. ÉVALUATION BASE :
      - Évaluer chaque règle BASE activée
      - Stocker les résultats dans breakdown[]
      - Calculer points_base = Σ règles BASE satisfaites

   d. ÉVALUATION BONUS_MATCH :
      - Évaluer les règles BONUS_MATCH ayant requires_input=false (auto)
      - Évaluer les règles ayant requires_input=true si bonus_predictions fourni
      - Calculer points_bonus_match = Σ règles BONUS_MATCH satisfaites

   e. MULTIPLICATEUR :
      - Si odds_multiplier_enabled = true :
          Lire odds_multiplier stocké sur la prediction (snapshot soumission)
          points_multiplied = points_base × odds_multiplier
      - Sinon : points_multiplied = points_base

   f. ÉVALUATION BONUS_META :
      - early_bird : calculer delta(submitted_at, fixture.scheduled_at)
      - streak : lire current_streak de l'utilisateur
      - full_matchday : vérifier si tous les matchs de la journée ont un prono
      - upset / jackpot : vérifier cote et score exact
      - Calculer points_bonus_meta = Σ règles META satisfaites

   g. PÉNALITÉS :
      - Évaluer chaque règle PENALTY activée
      - Calculer points_penalty = Σ pénalités encourues

   h. TOTAL :
      points_earned = max(
        settings.points_floor,
        round(points_multiplied) + points_bonus_match + points_bonus_meta - points_penalty
      )

   i. Mettre à jour prediction :
      {points_base, points_bonus_match, points_bonus_meta,
       points_multiplier, points_penalty, points_earned,
       breakdown, scoring_status: 'SCORED'}

5. Mettre à jour user streak (increment si winner correct, reset sinon)
6. Mettre à jour rankings (GLOBAL + SPORT + COMPETITION)
7. Mettre à jour XP + niveau utilisateur
8. Vérifier et débloquer badges
9. Logger scoring summary
```

---

## 5. Écrans Admin — paramétrage scoring

### 5.1 Architecture des écrans admin

```
AdminDashboard
├── AdminCompetitionsScreen     (SUPERADMIN — cf. spec admin existante)
├── AdminUsersScreen            (ADMIN + SUPERADMIN — cf. spec admin existante)
├── AdminScoringScreen          (SUPERADMIN) ← NOUVEAU
│   ├── AdminGlobalRulesScreen  (édition règles globales)
│   ├── AdminGlobalParamsScreen (paramètres globaux)
│   └── AdminRuleDetailScreen   (édition d'une règle)
├── AdminLeagueRulesScreen      (ADMIN — par ligue) ← NOUVEAU
│   └── AdminLeagueRuleEditScreen
└── AdminBadgesScreen           (SUPERADMIN) ← NOUVEAU
```

---

### 5.2 AdminScoringScreen *(SUPERADMIN)*

**Route :** `AdminScoring`

**Interface :**

```
← Admin           Règles de scoring

[Onglets] BASE | BONUS MATCH | BONUS META | MULTIPLICATEURS | MALUS

─── Football (8 règles BASE)
  ┌─────────────────────────────────────────────────┐
  │ ✅ Vainqueur correct         30 pts  [Éditer]   │
  │ ✅ Score exact               50 pts  [Éditer]   │
  │ ✅ Écart exact               25 pts  [Éditer]   │
  │ ✅ Les deux équipes marquent 15 pts  [Éditer]   │
  │ ✅ Plus de 2.5 buts          15 pts  [Éditer]   │
  │ ❌ Moins de 2.5 buts         15 pts  [Éditer]   │  ← désactivé globalement
  │ ✅ Vainqueur mi-temps        20 pts  [Éditer]   │
  │ ✅ Score mi-temps exact      35 pts  [Éditer]   │
  └─────────────────────────────────────────────────┘

─── Football (18 règles BONUS MATCH)
  [1er buteur]  [Dernier buteur]  [Buteur du match]
  [Doublé]  [Triplé]  [Nb buteurs exact]
  [Carton rouge match]  [Carton rouge équipe]  ...

[+ Voir les 32 autres règles]

─── Paramètres globaux  [→ AdminGlobalParams]
```

**Comportement :**
- Toggle ON/OFF sur chaque règle (désactivation globale — s'applique à toutes les ligues)
- Les règles désactivées globalement ne peuvent pas être réactivées dans une ligue
- Indicateur du nombre de ligues utilisant chaque règle

---

### 5.3 AdminGlobalParamsScreen *(SUPERADMIN)*

**Route :** `AdminGlobalParams`

**Interface — liste de paramètres groupés par catégorie :**

```
← Paramètres globaux

─── SCORING
  Streak se remet à 0 sur prono raté         [Toggle ON]
  Streak cross-sports                          [Toggle ON]
  Multiplicateurs de cote actifs               [Toggle ON]
  Bonus Early Bird actifs                      [Toggle ON]
  Malus activés                                [Toggle ON]
  Score minimum (floor)                        [  0  ] pts

─── GAMEPLAY
  Buteurs prédictibles par match               [  3  ] max
  Fermeture pronos avant match                 [  5  ] min
  Ligues max par utilisateur                   [ 10  ]
  Membres max par ligue (global)               [ 50  ]
  Points provisoires pendant les matchs        [Toggle ON]

─── FONCTIONNALITÉS
  Module prédiction buteurs                    [Toggle ON]
  Module prédiction cartons                    [Toggle ON]
  Notifications push                           [Toggle ON]
  Classement temps réel pendant matchs         [Toggle ON]

[Sauvegarder les modifications]
```

**UX :**
- Chaque paramètre a un `?` avec tooltip expliquant l'impact
- Bouton "Sauvegarder" global (pas de sauvegarde auto pour éviter les erreurs)
- Historique des 10 dernières modifications avec date + auteur

---

### 5.4 AdminRuleDetailScreen *(SUPERADMIN)*

**Route :** `AdminRuleDetail`  
**Params reçus :** `ruleId: string`

**Interface :**

```
← Règles de scoring      Édition d'une règle

──────────────────────────────────────────
1er buteur
football · BONUS_MATCH
──────────────────────────────────────────

Description :
  Le joueur prédit marque le 1er but du match.
  La prédiction est évaluée sur les ds_fixture_events
  (type GOAL ou PENALTY_GOAL, minute la plus basse).

Statut global :   [Toggle ● Actif]

Points par défaut :
  ┌────────────────────────────────────┐
  │  [  40  ] pts                      │
  │  Plage autorisée : 10 – 150 pts    │
  └────────────────────────────────────┘

Actif par défaut dans les nouvelles ligues :  [Toggle ON]

Nécessite une saisie joueur :  ✅ Oui (input_type: player_name)

──────────────────────────────────────────
STATISTIQUES D'UTILISATION
  2 ligues utilisent cette règle
  247 prédictions évaluées avec cette règle
  Taux de réussite : 12%
──────────────────────────────────────────

[Sauvegarder]  [Annuler]
```

---

### 5.5 AdminLeagueRulesScreen *(ADMIN — par ligue)*

**Route :** `AdminLeagueRules`  
**Params reçus :** `leagueId: string`  
**Accès :** Depuis LeagueDetailScreen si ADMIN

**Interface :**

```
← Friends League      Règles de scoring

ℹ Les règles désactivées globalement par le SuperAdmin
  ne peuvent pas être réactivées ici.

[Onglets] BASE | BONUS | MULTI | MALUS

─── Football — BASE
  ✅ Vainqueur correct
     Défaut : 30 pts   [  45  ] pts  ← customisé par l'admin

  ✅ Score exact
     Défaut : 50 pts   [  50  ] pts  ← valeur défaut

  ✅ Écart exact
     Défaut : 25 pts   [  20  ] pts  ← réduit

  ❌ Vainqueur mi-temps         [Toggle OFF]
     Défaut : 20 pts   [ 20 ] pts

─── Football — BONUS MATCH
  ✅ 1er buteur         Défaut : 40  [  40  ] pts
  ✅ Buteur du match    Défaut : 20  [  25  ] pts
  ❌ Triplé prédit      Défaut : 80  [  80  ] pts  ← désactivé dans cette ligue
  ✅ Carton rouge match Défaut : 25  [  25  ] pts

─── BONUS META
  ✅ Early Bird actif           [Toggle ON]
  ✅ Streak actif               [Toggle ON]
  ✅ Malus forfait (−5 pts)     [Toggle OFF]  ← admin peut activer le malus forfait

[Réinitialiser aux valeurs par défaut]
[Sauvegarder les modifications]
```

**Règles UX :**
- Un admin peut seulement désactiver des règles et ajuster les points dans la plage `[min_points, max_points]`
- Un admin ne peut pas activer une règle désactivée globalement (grisée + tooltip)
- La valeur par défaut est toujours visible pour référence
- Bouton "Réinitialiser" remet tout aux valeurs globales (confirmation requise)

---

### 5.6 AdminLeagueRuleEditScreen *(ADMIN)*

Modale ou sous-écran (selon UX flow choisi) pour éditer une seule règle dans une ligue :

```
Éditer : Vainqueur correct
Pour la ligue : Friends League

Valeur globale défaut : 30 pts
Plage autorisée : 10 – 100 pts

   ┌──────────────────────────────┐
   │  [  45  ]  pts               │
   └──────────────────────────────┘
   
   [Réinitialiser à 30]   [Sauvegarder]
```

---

### 5.7 AdminBadgesScreen *(SUPERADMIN)*

**Route :** `AdminBadges`

**Interface :**

```
← Admin           Badges

[+ Créer un badge]

Filtres : Tous | Football | Basketball | Tennis | Global
Filtres rareté : COMMON | RARE | EPIC | LEGENDARY

────────────────────────────────────────
[🏆] Oracle                 EPIC · Global
     "3 scores exacts consécutifs"
     Débloqué par : 12 utilisateurs   [Éditer]

[⚡] Early Bird              COMMON · Global
     "Premier prono > 72h avant le match"
     Débloqué par : 89 utilisateurs   [Éditer]

[🎯] Sniper                  RARE · Football
     "10 scores exacts en football"
     Débloqué par : 4 utilisateurs    [Éditer]

[???] Légende                 LEGENDARY · Global
     Condition secrète — 0 utilisateurs  [Éditer]
────────────────────────────────────────
```

**AdminBadgeEditScreen :**

```
Éditer badge : Oracle

Nom :         [Oracle             ]
Description : [3 scores exacts consécutifs]
Icône URL :   [https://...        ]
Sport :       [Global ▼]
Rareté :      [EPIC ▼]

Condition (JSON) :
┌──────────────────────────────────────────────┐
│ {                                            │
│   "type": "streak_exact_score",              │
│   "count": 3,                               │
│   "sport": null                              │
│ }                                            │
└──────────────────────────────────────────────┘

Actif :  [Toggle ON]

[Sauvegarder]  [Supprimer]
```

---

## 6. Impact sur les composants existants

### 6.1 Nouveaux endpoints API

| Méthode | Route | Auth | Description |
|---|---|---|---|
| `GET` | `/scoring/rules` | Public | Liste toutes les règles actives |
| `GET` | `/scoring/rules/:id` | JWT | Détail d'une règle |
| `GET` | `/scoring/settings` | Public | Paramètres globaux publics |
| `GET` | `/leagues/:id/rules` | JWT (membre) | Règles d'une ligue |
| `PUT` | `/leagues/:id/rules` | JWT (admin) | Mise à jour règles d'une ligue |
| `GET` | `/admin/scoring/rules` | SUPERADMIN | Toutes les règles (admin) |
| `PATCH` | `/admin/scoring/rules/:id` | SUPERADMIN | Modifier une règle globale |
| `GET` | `/admin/scoring/settings` | SUPERADMIN | Tous les paramètres |
| `PUT` | `/admin/scoring/settings` | SUPERADMIN | Mettre à jour les paramètres |
| `GET` | `/admin/badges` | SUPERADMIN | Tous les badges |
| `POST` | `/admin/badges` | SUPERADMIN | Créer un badge |
| `PATCH` | `/admin/badges/:id` | SUPERADMIN | Modifier un badge |
| `DELETE` | `/admin/badges/:id` | SUPERADMIN | Supprimer un badge |
| `GET` | `/gamification/stats/me` | JWT | Stats personnelles |
| `GET` | `/predictions/me` | JWT (existant) | + filtres status, sport |

### 6.2 Impact sur le module de scoring existant

| Composant | Modification |
|---|---|
| `CalculatePointsForEventUseCase` | Évaluation des 64 règles + nouveau pipeline de calcul |
| `ScoringRuleEvaluator` | Nouveaux évaluateurs : `first_scorer`, `red_card_any`, `streak`, `early_bird`, `btts`, `exact_goal_diff`, `first_goal_window`… |
| `PredictionRepository` | Lire/écrire `bonus_predictions`, `odds_multiplier`, `submitted_at` |
| `UserStreakService` | Nouveau service dédié à la gestion du streak (increment / reset) |
| `BadgeUnlockService` | Évaluation conditions badges à chaque scoring |
| `GlobalSettingsService` | Nouveau service — lecture/écriture `global_settings` avec cache |

### 6.3 Impact sur le mobile — PredictionForm

| Changement | Détail |
|---|---|
| Section 1 (score) | Saisie directe sans +/- — clavier numérique |
| Section 2 (bonus) | Collapsible — uniquement si `features.buteurs_enabled` ET `features.cartons_enabled` |
| Section 3 (récap points) | Calcul temps réel côté client (pas d'appel API) |
| Chargement initial | Appel `GET /scoring/rules?sport=football` pour savoir quels bonus afficher |
| Soumission | `POST /predictions` avec `prediction` + `bonus_predictions` |

### 6.4 Seed des 64 règles

À créer dans `SeedScoringRulesModule` — toutes les règles du catalogue avec leurs valeurs par défaut, min_points, max_points, et evaluator. Les règles marquées `is_default=false` (ex: `football_exact_opposite_score`) sont disponibles mais désactivées par défaut.

---

*PronoApp — Scoring v2 + Admin screens — 2026-05-16*
