# Spécifications Fonctionnelles — PronoApp

> **Version :** v1 — Mai 2026  
> **Statut :** Production (branche `feat/live-api-v2-allsports` en cours de merge)  
> **Sports couverts :** Football, Basketball, Tennis

---

## Table des matières

1. [Vision & Périmètre](#1-vision--périmètre)
2. [Authentification & Compte](#2-authentification--compte)
3. [Navigation & Matchs](#3-navigation--matchs)
4. [Pronostics](#4-pronostics)
5. [Ligues](#5-ligues)
6. [Live & Temps réel](#6-live--temps-réel)
7. [Classements](#7-classements)
8. [Gamification](#8-gamification)
9. [Insights](#9-insights)
10. [Scoring](#10-scoring)
11. [Compétitions couvertes](#11-compétitions-couvertes)
12. [Hors périmètre v1](#12-hors-périmètre-v1)

---

## 1. Vision & Périmètre

**PronoApp** est une application mobile de pronostics sportifs multi-sport permettant aux utilisateurs de :

- Prédire les résultats de matchs de football, basketball et tennis
- S'affronter dans des ligues privées ou publiques avec des amis
- Suivre les scores en temps réel
- Progresser via un système de points, niveaux et badges

**Utilisateurs cibles :** Fans de sport souhaitant pimenter le suivi des matchs via des pronostics entre amis.

**Modèle :** Application gratuite (v1). Aucun paiement réel impliqué — les points sont virtuels.

### 1.1 Principe premier : la performance

La performance perçue par **un joueur** est un principe premier, au même rang que l'exactitude des points
(décision de l'utilisateur, 2026-12-06) :

- **Jamais de lenteur perçue** : chaque écran s'affiche et réagit vite, sur téléphone et réseau mobile ; une attente
  inévitable est signalée (état de chargement), jamais un écran figé.
- **Aucune requête non optimisée** : pas de requête en boucle (N+1), pas de donnée chargée puis jetée, pas d'appel
  réseau ou de requête SQL superflu ; le nombre de requêtes d'un écran ne grandit pas avec le volume de données.
- **Exception assumée** : le polling (fournisseur football, rafraîchissements périodiques) est un choix par défaut,
  imposé par les contraintes du fournisseur ; il n'est pas compté comme une requête non optimisée.
- **Périmètre** : la performance d'un utilisateur, pas la montée en charge. La mesure en situation (simulation
  d'usage, type k6) est un outil en cours d'écriture par l'utilisateur.
- **Contrôle** : revue de performance à chaque fin de sprint, sur les parcours des tests de bout en bout
  (`/fin-sprint`), seuils et méthode dans `docs/architecture/QUALITY_ATTRIBUTES.md`.

---

## 2. Authentification & Compte

### 2.1 Inscription

- L'utilisateur crée un compte avec : prénom, nom, email, pseudo, date de naissance, mot de passe
- Le pseudo doit être unique (3–50 caractères, alphanumérique + underscore)
- Le mot de passe doit contenir au minimum 8 caractères, 1 majuscule, 1 minuscule, 1 chiffre
- L'utilisateur doit accepter les conditions d'utilisation
- Un indicateur de force du mot de passe est affiché

### 2.2 Connexion

- Connexion par email + mot de passe
- Connexion via compte Google (OAuth)
- Connexion via compte Microsoft (OAuth)
- Si l'email existe déjà, l'utilisateur est redirigé vers la connexion plutôt que l'inscription

### 2.3 Session & Sécurité

- La session est maintenue automatiquement (token renouvelé en arrière-plan)
- L'utilisateur peut se déconnecter de l'appareil actuel
- L'utilisateur peut se déconnecter de tous ses appareils simultanément

### 2.4 Profil utilisateur

- L'utilisateur consulte : prénom, nom, pseudo, email, date d'inscription
- L'utilisateur voit son niveau XP actuel
- L'utilisateur voit ses badges débloqués

### 2.5 Onboarding

- À la première connexion, un écran d'onboarding (3 slides animés) présente l'application
- Il n'est affiché qu'une seule fois

---

## 3. Navigation & Matchs

### 3.1 Accueil (Dashboard)

- L'utilisateur voit ses ligues actives avec un statut de contexte :
  - **LIVE** : un match de la ligue est en cours
  - **URGENT** : un match débute dans moins d'1h, pronostic non fait
  - **À_FAIRE** : des matchs à pronostiquer dans les prochains jours
  - **À_JOUR** : tous les matchs à venir ont été pronostiqués
- L'utilisateur voit ses prochains matchs à pronostiquer

### 3.2 Résultats

- L'utilisateur parcourt les matchs terminés
- Les matchs sont groupés par compétition, puis par journée/date
- L'utilisateur peut basculer entre vue "terminés" et "à venir" par compétition
- Chaque match affiche le score final

### 3.3 Matchs par sport

- L'utilisateur accède à la liste des matchs d'un sport donné
- Filtrage horizontal par compétition (onglets)
- Filtrage par saison
- Chaque match affiche : équipes, statut (LIVE/SCHEDULÉ/TERMINÉ), cotes 1/X/2

### 3.4 Détail d'un match

- L'utilisateur voit : compétition, saison, équipes, date/heure, statut, cotes
- Si le match est **LIVE** : score en temps réel (mis à jour automatiquement)
- Si l'utilisateur a un pronostic : affiché avec les points gagnés (après le match)
- Bouton d'accès au formulaire de pronostic si le match est SCHEDULÉ

---

## 4. Pronostics

### 4.1 Contraintes

- Un pronostic n'est possible que sur un match au statut **SCHEDULÉ** (non commencé)
- Le pronostic doit être soumis **avant le coup d'envoi**
- Un pronostic peut être modifié tant que le match n'a pas commencé (upsert)
- Un pronostic peut être lié à une ligue spécifique ou être "général"

### 4.2 Formulaires par sport

| Sport | Champs du pronostic |
|-------|---------------------|
| Football | Score domicile / extérieur (entiers ≥ 0) |
| Basketball | Score domicile / extérieur |
| Tennis | Résultat par sets (score de chaque set) |
| Rugby | Score domicile / extérieur |

### 4.3 Consultation

- L'utilisateur consulte l'historique de ses pronostics
- Pour chaque pronostic scoré : points gagnés + détail règle par règle

---

## 5. Ligues

### 5.1 Créer une ligue

- L'utilisateur renseigne : nom, description (optionnelle), type (PUBLIC/PRIVÉ), nombre max de membres (optionnel)
- Il sélectionne les compétitions suivies par la ligue (multi-sélection par sport)
- Il devient automatiquement **ADMIN** de la ligue
- Un code d'invitation de 8 caractères est généré automatiquement

### 5.2 Rejoindre une ligue

- L'utilisateur entre un code d'invitation de 8 caractères
- Si la ligue est pleine ou inactive, un message d'erreur est affiché
- Un utilisateur déjà membre ne peut pas rejoindre la même ligue deux fois

### 5.3 Mes ligues

- Liste de toutes les ligues dont l'utilisateur est membre
- Pour chaque ligue : nom, type (PUBLIC/PRIVÉ), nombre de membres, code d'invitation (visible)

### 5.4 Détail d'une ligue

- Informations générales : nom, type, membres, code d'invitation
- Liste des compétitions suivies (modifiable par l'ADMIN)
- Classement des membres (rang, points, pronostics corrects)
- **ADMIN uniquement :** modifier les compétitions, supprimer la ligue
- **Membres :** quitter la ligue (sauf le créateur)

### 5.5 Matchday de ligue

- Vue des matchs de la ligue, groupés par journée/round/semaine
- Chaque match affiche : équipes, sport, statut, score live, et statut du pronostic
- Indication du temps restant pour pronostiquer
- Navigation directe vers le formulaire de pronostic

### 5.6 Classement de ligue

- Membres classés par points décroissants
- Top 3 mis en valeur (or / argent / bronze)
- Affichage : rang, pseudo, pronostics corrects/total, points

---

## 6. Live & Temps réel

### 6.1 Écran Live

- Liste de tous les matchs en cours, groupés par compétition
- Filtrage par sport (Tous / Football / Basketball / Tennis)
- Score et minute/période en temps réel
- Rafraîchissement automatique toutes les 30 secondes

### 6.2 Scores en temps réel (dans les autres écrans)

- L'écran de détail d'un match s'abonne au flux live lors de l'ouverture
- Le score est mis à jour sans rechargement de la page

---

## 7. Classements

### 7.1 Scopes disponibles

| Scope | Description |
|-------|-------------|
| GLOBAL | Tous les utilisateurs de la plateforme |
| SPORT | Utilisateurs ayant pronostiqué sur un sport donné |
| COMPÉTITION | Utilisateurs ayant pronostiqué sur une compétition donnée |

### 7.2 Affichage

- Rang (avec couleur or/argent/bronze pour le top 3)
- Pseudo et avatar (initiale)
- Statistiques : pronostics corrects / total
- Points cumulés
- Pagination disponible (50 par page)

---

## 8. Gamification

### 8.1 XP & Niveaux

- L'utilisateur accumule des XP égaux aux points gagnés sur ses pronostics
- Le niveau augmente selon des seuils :

| Niveau | XP requis |
|--------|-----------|
| 1 | 0 |
| 2 | 100 |
| 3 | 300 |
| 5 | 1 000 |
| 10 | 5 000 |
| 15 | 15 000 |
| 20 | 30 000 |
| 25 | 50 000 |

### 8.2 Badges

- Badges disponibles globaux ou par sport
- Raretés : **COMMON**, **RARE**, **EPIC**, **LEGENDARY**
- Débloqués selon des conditions prédéfinies (stockées en JSON)
- L'utilisateur voit la liste complète (débloqués et non débloqués)

---

## 9. Insights

- Des informations contextuelles sont publiées sur les matchs
- Types : **STAT** (statistique), **INFO** (information générale), **RUMEUR** (non confirmé)
- Niveau de fiabilité : **HIGH**, **MEDIUM**, **LOW**
- Un insight peut être limité dans le temps (date d'expiration)
- Filtrage possible par sport ou par type

---

## 10. Scoring

### 10.1 Principe général

Le scoring est calculé automatiquement après la fin d'un match. Chaque pronostic est évalué règle par règle.

### 10.2 Règles de base

| Règle | Sport | Description |
|-------|-------|-------------|
| Vainqueur correct | Tous | Le résultat (victoire domicile / nul / victoire extérieur) est correct |
| Score exact | Tous | Le score exact correspond |
| Différence de buts | Football | La différence de buts est correcte (sans forcément le score exact) |
| Sets corrects | Tennis | Le nombre de sets correct |
| Score de sets | Tennis | Le score de chaque set correct |

### 10.3 Modificateurs

| Modificateur | Description |
|--------------|-------------|
| Bonus de série (streak) | Bonus pour X pronostics corrects consécutifs |
| Multiplicateur de cote | Points × cote de l'équipe prédite gagnante |
| Pénalité | Malus pour pronostic très éloigné du résultat |

### 10.4 Personnalisation par ligue

L'ADMIN d'une ligue peut modifier les points attribués par règle dans sa ligue (ex : score exact = 10 pts au lieu de 5 pts par défaut).

---

## 11. Compétitions couvertes

### Football (19 compétitions)

| Région | Compétitions |
|--------|--------------|
| Coupes d'Europe | Champions League, Europa League, Conference League |
| Angleterre | Premier League, FA Cup, Carabao Cup |
| Espagne | La Liga, Copa del Rey |
| Allemagne | Bundesliga, DFB Pokal |
| Italie | Serie A, Coppa Italia |
| France | Ligue 1, Coupe de France |
| Pays-Bas | Eredivisie, KNVB Beker |
| Portugal | Primeira Liga, Taça de Portugal |

### Basketball (2 compétitions)

| Région | Compétitions |
|--------|--------------|
| USA | NBA |
| Europe | EuroLeague |

### Tennis (14 tournois)

| Catégorie | Tournois |
|-----------|---------|
| Grand Chelem | Australian Open, Roland Garros, Wimbledon, US Open |
| ATP Masters 1000 | Indian Wells, Miami, Monte-Carlo, Madrid, Rome, Canadian Open, Cincinnati, Shanghai, Paris |

---

## 12. Hors périmètre v1

| Feature | Raison |
|---------|--------|
| Push notifications | Non implémenté |
| Mode hors-ligne | Requiert une connexion internet |
| Chat / fonctionnalités sociales | Hors périmètre |
| Paiement / ligues premium | Hors périmètre |
| Recherche full-text | Elasticsearch non intégré |
| Dark mode | Non implémenté |
| Multi-langue | Application uniquement en français |
| Statistiques ML / prédictions IA | Hors périmètre |
| Odds réelles (API bookmaker) | Non intégré |
| Rugby (compétitions) | Formulaire prêt, aucune compétition configurée |
