# PronoApp — Spec Complémentaire v1.1

> **Date :** 2026-05-16  
> **Statut :** Proposition — à valider  
> **Périmètre :** Écrans manquants · Système de scoring complet · UX/UI recommendations

---

## Table des matières

1. [Écrans manquants — inventaire & propositions](#1-écrans-manquants)
2. [Composant PredictionForm — saisie directe](#2-composant-predictionform)
3. [Système de scoring complet](#3-système-de-scoring-complet)
4. [Mécanique de suspense & engagement](#4-mécanique-de-suspense)
5. [Écrans à créer — specs détaillées](#5-écrans-à-créer)
6. [Règles UX/UI à respecter](#6-règles-ux-ui)

---

## 1. Écrans manquants

### 1.1 Inventaire actuel (18 écrans documentés)

| Catégorie | Écrans existants |
|---|---|
| Auth | Splash, Onboarding, AuthChoice, Login, Register |
| Nav principale | Home, Profile, Leaderboard |
| Ligues | MyLeagues, CreateLeague, JoinLeague, LeagueDetail, LeagueMatchday |
| Matchs | SportEvents, Results, EventDetail, PredictionForm, Live |

**Total : 18 écrans**

---

### 1.2 Écrans manquants identifiés (11 proposés)

| # | Écran | Priorité | Justification |
|---|---|---|---|
| 1 | **MyPredictionsScreen** | 🔴 Critique | L'utilisateur n'a aucun endroit pour consulter l'historique de ses pronos et ses points détaillés |
| 2 | **MatchDetailLiveScreen** | 🔴 Critique | EventDetail en mode LIVE mérite un écran dédié (timeline d'événements, score en direct, overlay pronostic) |
| 3 | **ScoringBreakdownScreen** | 🔴 Critique | Après un match terminé : détail règle par règle des points gagnés (engagement post-match) |
| 4 | **BadgesScreen** | 🟠 Important | Voir ses badges + badges à débloquer (moteur de progression) |
| 5 | **UserStatsScreen** | 🟠 Important | Stats perso : % corrects, sport favori, streak actuel, historique XP |
| 6 | **NotificationsScreen** | 🟠 Important | Centre de notifications (matchs à venir, résultats, badges débloqués) |
| 7 | **LeagueLeaderboardScreen** | 🟡 Utile | Classement dédié d'une ligue avec historique hebdo |
| 8 | **SearchScreen** | 🟡 Utile | Recherche globale de compétitions, matchs, joueurs |
| 9 | **CompetitionDetailScreen** | 🟡 Utile | Page d'une compétition (fixtures, classement ligue si tracked) |
| 10 | **OnboardingPredictionScreen** | 🟡 Utile | Tutorial interactif "faire son premier prono" (first-time user) |
| 11 | **LiveMatchTimelineScreen** | 🟡 Utile | Vue plein écran d'un match LIVE avec timeline d'événements (buts, cartons) |

---

## 2. Composant PredictionForm

### 2.1 Principe : saisie directe (sans +/-)

> **Règle d'or :** L'utilisateur tape directement le score dans un champ numérique natif. Aucun bouton +/-. Le clavier numérique apparaît automatiquement.

**Justification UX :**
- Le clavier numérique natif est 3× plus rapide que des taps répétés sur + ou -
- Les scores de basket peuvent dépasser 100 points (inutilisable avec +/-)
- Moins de taps = moins de friction = plus de pronos soumis
- Pattern validé par FanTeam, SuperSix, Sorare

### 2.2 Comportement du ScoreInput

```
Règles de validation :
  - Type : integer ≥ 0
  - Pas de valeur par défaut affichée (placeholder "–" ou "?")
  - Tap sur le champ → focus + clavier numérique (keyboardType="numeric")
  - Saisie instantanée, pas de validation onBlur
  - Valeur max : 99 (football/tennis), 999 (basketball)
  - Suppression → revient à l'état vide (pas à 0)
  - Le bouton "Soumettre" est désactivé tant qu'un champ est vide

Animation :
  - Focus : border cyan + légère scale(1.05) du champ
  - Saisie : micro-animation de "pop" sur la valeur
  - Validation : check vert animé si score cohérent (ex: tennis set valide)
```

### 2.3 Wireframe PredictionForm Football/Basketball

```
┌──────────────────────────────────────┐
│  Champions League · J5               │
│                                      │
│  ┌─────────┐  vs  ┌─────────┐       │
│  │  [LOGO] │      │  [LOGO] │       │
│  │  PSG    │      │  Bayern │       │
│  └─────────┘      └─────────┘       │
│                                      │
│  ┌──────────┐  –  ┌──────────┐      │
│  │    2     │     │    1     │      │  ← ScoreInput (tap = clavier numérique)
│  └──────────┘     └──────────┘      │
│                                      │
│  ⚡ Cote PSG gagne : ×2.10           │  ← Multiplicateur de points visible AVANT soumission
│  💡 Score exact = jusqu'à +180 pts  │  ← Estimation points max visible
│                                      │
│  ─────────────────────────────────  │
│  Déjà pronostiqué ? Modifie jusqu'à │
│  ── 2h 34min avant le coup d'envoi  │  ← Countdown
│                                      │
│  ┌──────────────────────────────┐   │
│  │      ✓  SOUMETTRE MON PRONO  │   │
│  └──────────────────────────────┘   │
└──────────────────────────────────────┘
```

### 2.4 Wireframe PredictionForm Tennis

```
┌──────────────────────────────────────┐
│  Roland Garros · QF                  │
│                                      │
│  Djokovic  vs  Alcaraz               │
│                                      │
│  SET 1    ┌────┐  –  ┌────┐         │
│           │ 6  │     │ 4  │         │
│           └────┘     └────┘         │
│                                      │
│  SET 2    ┌────┐  –  ┌────┐         │
│           │ 7  │     │ 5  │         │
│           └────┘     └────┘         │
│                                      │
│  SET 3    ┌────┐  –  ┌────┐         │
│           │    │     │    │  ← vide │
│           └────┘     └────┘         │
│                                      │
│  [+ Ajouter un set]                  │
│  [- Supprimer le dernier set]        │
│                                      │
│  ⚡ Alcaraz gagne : ×1.85            │
│  💡 Score de sets exact = +220 pts   │
│                                      │
│  [      ✓  SOUMETTRE MON PRONO     ] │
└──────────────────────────────────────┘
```

---

## 3. Système de scoring complet

### 3.1 Philosophie générale

> **Objectif :** Les joueurs doivent avoir envie de pronostiquer même les matchs "évidents", et doivent rester engagés jusqu'à la dernière minute d'un match, voire après (scoring bonus post-match).

**3 axes de points :**
1. **Points de base** — ce que tu as prédit (résultat, score, sets)
2. **Multiplicateurs** — combien ta prédiction était audacieuse (cotes)
3. **Bonus contextuels** — streak, rapidité, difficultés particulières

---

### 3.2 Points de base par sport

#### Football

| Règle | Clé | Points défaut | Condition |
|---|---|---|---|
| Vainqueur correct | `correct_winner` | **30 pts** | Bonne équipe gagnante OU nul prédit = nul réel |
| Différence de buts correcte | `correct_goal_diff` | **20 pts** | Même écart (ex: +2) peu importe le score |
| Score exact | `exact_score` | **50 pts** | Score home ET away identiques |
| Les deux équipes marquent | `btts` | **10 pts** | Both Teams To Score |
| Plus de X buts total | `over_under` | **15 pts** | Total buts > ou < seuil prédéfini du match |

**Exemple calcul football :**
Prono PSG 2-1 / Résultat PSG 3-1 →
- Vainqueur correct ✓ = +30
- Différence de buts correcte ✓ (+2) = +20
- Score exact ✗ = 0
- BTTS ✓ = +10
- **Total base : 60 pts**

#### Basketball

| Règle | Clé | Points | Condition |
|---|---|---|---|
| Vainqueur correct | `correct_winner` | **30 pts** | |
| Écart correct (±10 pts) | `correct_margin_10` | **20 pts** | Écart réel dans ±10 pts de l'écart prédit |
| Écart correct (±5 pts) | `correct_margin_5` | **35 pts** | Plus précis |
| Score exact (±3 pts chaque) | `near_exact_score` | **50 pts** | Chaque score ±3 pts |

#### Tennis

| Règle | Clé | Points | Condition |
|---|---|---|---|
| Vainqueur correct | `correct_winner` | **30 pts** | |
| Nombre de sets correct | `correct_set_count` | **25 pts** | Ex: 3 sets au lieu de 2 |
| Score de chaque set correct | `exact_set_score` | **40 pts** | Chaque set exactement |
| Score global sets correct | `correct_sets_ratio` | **50 pts** | Ex: 2-0, 2-1, 3-1... |

---

### 3.3 Multiplicateurs de cote (le cœur du système d'audace)

> **Principe :** Pronostiquer le favori rapporte moins. Pronostiquer le outsider rapporte beaucoup plus.

```
Points finaux = Points_base × Multiplicateur_cote
```

| Cote de l'équipe prédite gagnante | Multiplicateur | Exemple |
|---|---|---|
| < 1.30 (grand favori) | **×0.8** | Prono PSG contre Auxerre : malus |
| 1.30 – 1.60 | **×1.0** | Neutre |
| 1.61 – 2.20 | **×1.3** | Légère prime |
| 2.21 – 3.00 | **×1.6** | Bon outsider |
| 3.01 – 5.00 | **×2.0** | Coup d'audace |
| > 5.00 (grand outsider) | **×2.5** | Coup de génie |
| Nul prédit | **×1.4** | Le nul est toujours risqué |

**Cas particulier tennis/basket :** pas de cote nul → multiplicateur uniquement sur vainqueur.

**Note UX importante :** Le multiplicateur est affiché EN TEMPS RÉEL dans le formulaire de prono, avant soumission. Le joueur voit "⚡ ×2.0 — Potentiel : ~160 pts" ce qui l'incite à oser.

---

### 3.4 Bonus contextuels (le suspense jusqu'au bout)

#### A — Bonus de série (Streak)

> Ces points tombent après chaque match. Un joueur en streak a TRÈS envie de continuer.

| Streak | Bonus | Affichage |
|---|---|---|
| 3 pronos corrects consécutifs | **+15 pts** | 🔥 Série de 3 |
| 5 pronos corrects consécutifs | **+30 pts** | 🔥🔥 Série de 5 |
| 10 pronos corrects consécutifs | **+75 pts** | 🔥🔥🔥 Série de 10 |
| 20 pronos corrects consécutifs | **+200 pts** | 💥 LÉGENDAIRE |

Le streak est **cross-sports** (tous sports confondus) et **cross-compétitions**.

Un seul prono incorrect remet le streak à 0. C'est volontairement cruel : ça crée de l'engagement émotionnel.

#### B — Bonus Rapidité ("Early Bird")

> Récompense les joueurs qui se mouillent tôt, avant les nouvelles importantes.

| Quand le prono est soumis | Bonus |
|---|---|
| > 72h avant le match | **+20 pts** |
| 24h – 72h avant | **+10 pts** |
| 1h – 24h avant | **+5 pts** |
| < 1h avant | **+0 pts** |

**Intérêt UX :** Les joueurs ouvrent l'app plus tôt dans la semaine pour "sécuriser" leur bonus.

#### C — Bonus Perfectionniste

| Condition | Bonus |
|---|---|
| Tous les matchs du jour pronostiqués (≥ 3 matchs) | **+25 pts** |
| Tous les matchs d'une journée de ligue pronostiqués | **+30 pts** |
| Premier prono de la saison sur une compétition | **+10 pts** |

#### D — Bonus Surprise ("Résultat inattendu")

> Quand un résultat est statistiquement rare, tout le monde qui l'avait prédit est récompensé.

| Condition | Bonus |
|---|---|
| Score exact d'un match avec cote > 5.0 | **+100 pts** |
| Vainqueur correct avec cote > 3.0 | **+40 pts** |
| Nul prédit sur un match à cote nul > 4.0 | **+50 pts** |

Ces bonus arrivent par notification push. Effet "jackpot" garanti.

---

### 3.5 Système de Malus (les pénalités)

> Ne pas pronostiquer n'est pas sanctionné (on reste ouvert). Mais prédire l'inverse exact ou l'absurde est pénalisé légèrement pour éviter les trolls.

| Condition | Malus |
|---|---|
| Score exact opposé (ex: 0-3 prédit, réel 3-0) | **-15 pts** |
| Écart de 5+ buts (football) avec mauvais vainqueur | **-10 pts** |

**Règle :** Le score total d'un joueur ne peut **jamais** descendre sous 0 (aucune dette de points).

---

### 3.6 Personnalisation par ligue

> L'admin d'une ligue peut modifier les valeurs par défaut (pas les multiplicateurs de cote, ceux-ci sont globaux).

| Paramètre personnalisable | Valeur par défaut | Plage autorisée |
|---|---|---|
| Points vainqueur correct | 30 | 10 – 100 |
| Points score exact | 50 | 20 – 200 |
| Points différence de buts | 20 | 0 – 50 |
| Bonus streak actif | oui | oui/non |
| Bonus Early Bird actif | oui | oui/non |
| Malus actifs | oui | oui/non |

---

### 3.7 Tableau récapitulatif — points max théoriques

| Sport | Situation idéale | Points max estimés |
|---|---|---|
| Football | Score exact + BTTS + Early Bird 72h + Streak 5 + cote ×2.0 | ~290 pts |
| Basketball | Score quasi-exact + margin 5 + cote ×1.6 | ~200 pts |
| Tennis | Sets exact + score chaque set + Early Bird | ~250 pts |
| **Grand Jackpot** | Score exact outsider cote 6.0 + streak 10 + Early Bird | **~500 pts** |

---

## 4. Mécanique de suspense & engagement

### 4.1 Points en temps réel PENDANT le match (Live Scoring)

> **Proposition clé :** Pendant un match LIVE, les points "s'accumulent" visuellement même si le score définitif n'est pas encore connu.

**Principe :**
- Dès qu'un match commence, si le score live correspond à ton prono → les points "attribués" s'affichent **provisoirement** en couleur verte sur l'écran Live et sur le classement
- Ces points sont marqués 🟡 (provisoires) jusqu'à la fin du match
- Si le score change (adversaire égalise), les points provisoires disparaissent → tension maximale
- À la fin du match → points définitifs calculés, les 🟡 passent en ✅

**Impact :** Les joueurs regardent les matchs en ayant l'app ouverte pour voir leur score évoluer en temps réel.

### 4.2 "Last Minute Points" — l'engagement jusqu'au coup de sifflet final

> Même si tu as prédit le mauvais vainqueur, il reste des points à gagner jusqu'à la toute fin.

**Exemple football :**
- Match PSG 0-0 à la 80ème minute
- Tu avais prédit PSG 2-1 → le vainqueur semble raté → MAIS...
- Si PSG marque à la 89ème : tu gagnes vainqueur + BTTS + peut-être score exact
- L'app affiche pendant le match : **"Il te manque 1 but pour gagner +80 pts"**

Cette information contextuelle est affichée sur l'écran MatchDetail LIVE.

### 4.3 Notifications Push — séquence d'engagement

| Timing | Notification | Objectif |
|---|---|---|
| J-3 avant un match | "🎯 PSG-Bayern dans 3 jours — Prono Early Bird +20 pts" | Anticiper |
| J-1, 20h | "⏰ Dernière soirée pour pronostiquer 4 matchs de demain" | Urgence |
| H-2 | "⚡ Plus que 2h — ton prono rapportera ×2.0 si Bayern gagne" | Rappel cote |
| Coup d'envoi | "🔴 PSG-Bayern est EN DIRECT — Suis le score" | Live engagement |
| But marqué | "⚽ But ! PSG mène 1-0 — tu as prédit PSG gagnant 👍" | Feedback immédiat |
| Mi-temps | "📊 Mi-temps : tu es 3ème dans ta ligue Friends. Le 2ème a 15 pts d'avance" | Compétition sociale |
| Fin match | "🏆 Match terminé ! Tu gagnes 140 pts (+streak ×3 🔥)" | Récompense |
| Post-match | "🎖️ Badge débloqué : Oracle ×3 (3 scores exacts consécutifs)" | Progression |

### 4.4 Classement en temps réel pendant les matchs

Pendant une journée de matchs :
- Le classement d'une ligue se met à jour **en temps réel** avec les points provisoires
- Les positions changent visuellement avec des animations (↑3 🟢 / ↓2 🔴)
- Un bandeau "Match en cours — classement live" indique que les positions peuvent encore changer
- Après tous les matchs : classement définitif

---

## 5. Écrans à créer — specs détaillées

---

### 5.1 MyPredictionsScreen

**Route :** `MyPredictions`  
**Accès :** Onglet dédié ou depuis Profile

**Interface :**
```
[Filtres] : Tous | En attente | Gagnés | Ratés | En cours
[Filtres sport] : Football | Basketball | Tennis

Card prono :
  [Logo compétition]  PSG 2-1 Bayern (mon prono)
  [Match result]      PSG 3-1 Bayern (résultat réel)  
  [Points]            ✓ +80 pts    [Détail →]
                      ↳ Vainqueur +30 · Diff buts +20 · BTTS +10 · ×2.0
  [Statut badge]      ✅ Terminé   🟡 En cours   ⏳ À venir
```

**Organisms utilisés :** PredictionHistoryList  
**Services :** `predictionsService.getMyPredictions(filters)`  
**Navigation :** Tap → ScoringBreakdownScreen `{ predictionId }`

---

### 5.2 ScoringBreakdownScreen

**Route :** `ScoringBreakdown`  
**Params reçus :** `predictionId: string`, `fixtureId: string`

**Interface :**
```
Header : PSG 3-1 Bayern · Champions League · J5

┌─────────────────────────────────────┐
│  TON PRONO          RÉSULTAT RÉEL   │
│  PSG 2 – 1 Bayern   PSG 3 – 1 Bayern│
└─────────────────────────────────────┘

DÉTAIL DES POINTS :
  ✅ Vainqueur correct          +30 pts
  ✅ Différence de buts (+2)    +20 pts
  ❌ Score exact                  0 pts
  ✅ Les 2 équipes marquent     +10 pts
  ─────────────────────────────────
  Sous-total base               60 pts
  × Multiplicateur cote ×2.0   × 2.0
  ─────────────────────────────────
  Total points                 120 pts
  + Bonus Early Bird (72h)     +20 pts
  + Bonus Streak ×3 🔥         +15 pts
  ─────────────────────────────────
  TOTAL FINAL                 155 pts  ← animé, se remplit progressivement
```

**UX key :** L'animation des points qui "tombent" un par un crée un effet satisfaisant.  
**Services :** `predictionsService.getPredictionDetail(predictionId)`  
**Navigation :** Pas de navigation sortante (écran terminal)

---

### 5.3 BadgesScreen

**Route :** `Badges`  
**Accès :** Depuis ProfileScreen ou via notification

**Interface :**
```
[Mes badges]  [Tous les badges]   ← toggle

Filtre : Tous | Football | Basketball | Tennis | Global

Section "Débloqués" :
  [Icon] Oracle           EPIC    "3 scores exacts d'affilée"  · Débloqué 12 mars
  [Icon] Chasseur         RARE    "Prédit 5 outsiders gagnants"

Section "À débloquer" (verrouillés, aperçu flou) :
  [???]  Légendaire       EPIC    "10 scores exacts d'affilée"  → 7/10
  [???]  ???              LEGENDARY  ???                         (mystère total)
```

**Notes UX :**
- Les badges LEGENDARY sont complètement mystérieux (description cachée) jusqu'à déverrouillage
- Barre de progression sur les badges partiellement avancés
- Animation "unlock" au premier chargement si badge récemment débloqué

**Services :** `gamificationService.getAllBadges()` · `gamificationService.getMyBadges()`

---

### 5.4 UserStatsScreen

**Route :** `UserStats`  
**Accès :** Depuis ProfileScreen

**Interface :**
```
📊 MES STATISTIQUES

┌──────┬──────┬──────┬──────┐
│ 247  │ 38%  │  🔥7 │  12  │
│pronos│corrects│streak│niveaux│
└──────┴──────┴──────┴──────┘

Sport favori : ⚽ Football (68% de tes pronos)

Graphique : Points gagnés par semaine (8 dernières semaines)
[bar chart simple]

TOP COMPÉTITIONS :
  Champions League  42/96 pronos · 44% corrects
  Premier League    38/80 pronos · 47% corrects
  NBA               21/45 pronos · 31% corrects

PROGRESSION XP :
  Niveau 7 ████████░░ 3 420 / 5 000 XP
  Il te manque 1 580 XP pour atteindre le niveau 8
```

**Services :** `gamificationService.getUserStats(userId)`  
**Note technique :** Nécessite un endpoint dédié `GET /gamification/stats/me`

---

### 5.5 LiveMatchTimelineScreen

**Route :** `LiveMatchTimeline`  
**Params reçus :** `fixtureId: string`  
**Accès :** Depuis LiveScreen ou EventDetail (quand LIVE)

**Interface :**
```
← LIVE                              [67']  🔴

┌────────────────────────────────────┐
│  PSG                    Bayern     │
│  🔵                     ⚪         │
│                                    │
│           2    –    1              │  ← Score géant, temps réel
│                                    │
│  [Cote PSG gagne : ×2.10]         │
└────────────────────────────────────┘

MON PRONO :  PSG 2 – 1 Bayern  ✓ En bonne voie (+80 pts potentiels)
             "Il te manque 1 but Bayern pour le score exact"

TIMELINE :
  67'  ⚽  Mbappé  PSG 2-1
  45+2 ─── Mi-temps ───────────────
  34'  ⚽  Müller  PSG 1-1
  12'  ⚽  Dembélé PSG 1-0
  0'   ─── Coup d'envoi ────────────

[Voir le classement live de ta ligue →]
```

**Mise à jour :** Socket.io temps réel pour chaque événement (but, carton)  
**Services :** `liveService.subscribeToMatch(fixtureId, cb)` · `eventsService.getMatchEvents(fixtureId)`

---

### 5.6 NotificationsScreen

**Route :** `Notifications`  
**Accès :** Icône cloche dans le header (badge rouge si non lues)

**Interface :**
```
[Tout marquer comme lu]

AUJOURD'HUI
  🏆 Tu as gagné 155 pts sur PSG-Bayern !      [→]  il y a 2h
  🎖️ Badge débloqué : Oracle ×3               [→]  il y a 2h
  🔴 PSG-Bayern est EN DIRECT                  [→]  il y a 4h

HIER
  ⏰ Rappel : 3 matchs demain à pronostiquer   [→]  hier 20h
  📈 Tu es passé 2ème dans la ligue "Friends"  [→]  hier 18h
```

**Comportement :** Tap → navigation vers le screen concerné (EventDetail, ScoringBreakdown, Badges, LeagueLeaderboard)  
**Services :** `notificationsService.getNotifications()` · `notificationsService.markAllAsRead()`  
**Note backend :** Nécessite table `notifications` + endpoint `GET /notifications`

---

### 5.7 LeagueLeaderboardScreen

**Route :** `LeagueLeaderboard`  
**Params reçus :** `leagueId: string`, `leagueName: string`

**Interface :**
```
← Friends League                    [Live 🔴]

Filtres : Cette semaine | Ce mois | Total saison

[Bandeau si matchs en cours]
  "3 matchs en cours — classement provisoire"

#1  🥇  iba moulinga      1 240 pts  ↑1 🟢   · 48/96 · 50%
#2  🥈  Jean D.           1 180 pts     ──    · 41/90 · 45%
#3  🥉  Alice M.          1 020 pts  ↓1 🔴   · 38/85 · 44%
...

[TOI → #4] Tu M.         890 pts   ↑2 🟢   · Écart : -130 pts

[📊 Voir mes stats dans cette ligue →]
```

**Note UX :** Le joueur connecté est toujours visible même s'il est page 3. Son rang est "épinglé" en bas.

---

### 5.8 CompetitionDetailScreen

**Route :** `CompetitionDetail`  
**Params reçus :** `competitionId: string`

**Interface :**
```
[Logo]  Champions League         UEFA
        Août 25 → Juin 26

Onglets : FIXTURES  |  À VENIR  |  CLASSEMENT

FIXTURES (derniers résultats) :
  [MatchCard FINISHED × N]

À VENIR :
  [MatchCard SCHEDULED × N]

MON PRONO SUR CETTE COMPET :
  47% de réussite · 42 pronos · 2ème de ma ligue
```

**Services :** `eventsService.getCompetitionFixtures(competitionId, status)`

---

## 6. Règles UX/UI à respecter

### 6.1 Navigation

| Règle | Justification |
|---|---|
| Le bottom nav est toujours visible (sauf PredictionForm et onboarding) | Zéro dead-end, l'utilisateur se repère toujours |
| La tab "Live" pulse avec un point rouge si matchs en cours | Attire l'attention sans être intrusif |
| La tab "Accueil" affiche un badge si pronos urgents à faire | Rappel discret d'action à faire |
| Swipe-back natif partout sur iOS | UX standard iOS |
| Pas de modale sauf confirmations destructrices (supprimer, quitter) | Les modales cassent le flow |
| Max 3 niveaux de profondeur dans la navigation | Au-delà : l'utilisateur se perd |

### 6.2 Formulaire PredictionForm

| Règle | Détail |
|---|---|
| Saisie directe uniquement | Clavier numérique (keyboardType="numeric"), pas de +/- |
| Cote + points potentiels affichés en temps réel | Le joueur voit l'intérêt de son prono avant de soumettre |
| Countdown avant le match | "Modifiable encore 2h 34min" → urgence positive |
| Submit désactivé si score incomplet | Pas d'erreur possible |
| Confirmation légère (toast, pas modal) | Fluidité |
| Upsert transparent | "Ton prono a été mis à jour" — pas de friction |
| Swipe-down pour fermer si présenté en modal | Sur certains flows (ex: depuis LeagueMatchday) |

### 6.3 Retour utilisateur (Feedback)

| Moment | Feedback |
|---|---|
| Prono soumis | Toast "✓ Prono enregistré" + haptic light |
| Badge débloqué | Sheet "plein écran" avec animation + haptic success |
| Points gagnés (post-match) | Notification + animation confetti si > 100 pts |
| Streak maintenu | "🔥 Série de 5 !" + haptic medium |
| Erreur réseau | Retry automatique + toast "Reconnexion..." |
| Match LIVE → premier but | Notification si l'app est en arrière-plan |

### 6.4 États vides (Empty States)

> Chaque état vide doit contenir une action claire.

| Écran | Empty state | CTA |
|---|---|---|
| HomeScreen (sans ligues) | "Tu n'as pas encore de ligue" | [Créer une ligue] [Rejoindre] |
| MyPredictions (0 prono) | "Aucun pronostic encore" | [Voir les matchs à venir] |
| LeaderboardScreen | "Pas encore de classement" | [Faire mes premiers pronos] |
| BadgesScreen (0 badge) | "Fais tes premiers pronos pour débloquer des badges" | [Pronostiquer maintenant] |
| LiveScreen | "Aucun match en direct" + icône satellite | (attente passive) |

### 6.5 Performance & UX technique

| Règle | Détail |
|---|---|
| Skeleton loading partout | Jamais d'écran blanc, jamais de spinner seul |
| Optimistic update sur les pronos | L'UI se met à jour immédiatement, sync en arrière-plan |
| Pull-to-refresh sur toutes les listes | Geste naturel mobile |
| Infinite scroll (pas de pagination) | Sur les listes longues (pronos, classements, résultats) |
| Cache local (React Query / SWR) | Les données récentes sont affichées immédiatement |
| Reconnexion WebSocket automatique | L'utilisateur ne voit pas les coupures réseau courtes |

### 6.6 Accessibilité minimale

| Règle |
|---|
| Taille de touche min 44×44 dp (Apple HIG) |
| Contraste texte ≥ 4.5:1 sur les fonds dark |
| Labels accessibles sur les icônes (accessibilityLabel) |
| Support VoiceOver / TalkBack sur les actions principales |

---

## Résumé — delta v1 → v1.1

| Catégorie | Ajout |
|---|---|
| **Écrans** | +8 nouveaux (MyPredictions, ScoringBreakdown, Badges, UserStats, LiveMatchTimeline, Notifications, LeagueLeaderboard, CompetitionDetail) |
| **Scoring** | Système complet : 5 règles foot · 4 basket · 4 tennis · multiplicateurs cote × 6 paliers · 4 types de bonus · malus |
| **PredictionForm** | Saisie directe (pas de +/-) · Cote affichée en temps réel · Countdown |
| **Live Scoring** | Points provisoires pendant le match · "Il te manque X pour gagner Y pts" |
| **Notifications** | Séquence J-3 → post-match · Badges · Classement |
| **Backend requis** | `GET /gamification/stats/me` · `GET /notifications` · Table notifications · Points provisoires |

---

## 7. Corrections et clarifications

### 7.1 PredictionFormUnit — saisie directe (référence)

> **Correction :** Les wireframes screens (screens-3-pronos-scoring.html) montrent des boutons +/- sur le `PredictionFormUnit`. C'est une erreur de conception dans les maquettes. **La référence est la spec §2** : saisie directe via clavier numérique natif (`keyboardType="numeric"`), sans boutons +/-.

Les maquettes screens sont à corriger à l'occasion, mais la règle d'implémentation est :
- Tap sur le champ → focus + clavier numérique natif
- Aucun bouton +/-
- Valeur max : 99 (football/tennis), 999 (basketball)
- Placeholder "–" ou "?" (pas de 0 par défaut)

---

### 7.2 Icônes compétitions et équipes

> **Besoin :** Afficher les logos de compétitions et les écussons d'équipes dans toutes les cards et écrans (MatchCard, LeagueCard, CompetitionDetail, EventDetail, etc.).

**Source à explorer :** AllSportsAPI expose des URLs d'images pour les compétitions (`league_logo`) et les équipes (`team_logo`) dans les réponses `met=Leagues` et `met=Fixtures`.

**Stratégie :**
- Stocker les URLs de logos dans `ds_competitions.logo_url` et dans les fixtures
- Côté mobile : Image React Native avec fallback sur initiales si URL absente
- Pas de proxy d'images nécessaire en v1 — URLs AllSports directes

**Priorité :** P3 — non bloquant, à intégrer progressivement dans les composants lors de leur création.

---

*PronoApp v1.1 — Spec complémentaire — 2026-05-16*
