# Spec — Rôles & Administration

> **Statut** : draft  
> **Date** : 2026-05-16  
> **Périmètre** : modèle de rôles, gestion dynamique des compétitions, UI admin mobile, endpoints API

---

## Table des matières

1. [Modèle de rôles](#1-modèle-de-rôles)
2. [Bootstrap SuperAdmin](#2-bootstrap-superadmin)
3. [Périmètre par rôle](#3-périmètre-par-rôle)
4. [Gestion des compétitions](#4-gestion-des-compétitions)
5. [Gestion des utilisateurs (Admin)](#5-gestion-des-utilisateurs-admin)
6. [Écrans mobile — Admin UI](#6-écrans-mobile--admin-ui)
7. [Endpoints API](#7-endpoints-api)
8. [Impact sur les modules existants](#8-impact-sur-les-modules-existants)

---

## 1. Modèle de rôles

Trois niveaux, hiérarchiques et non-cumulatifs (chaque rôle inclut les droits du niveau inférieur).

| Rôle | Cardinalité | Création | Description |
|---|---|---|---|
| `SUPERADMIN` | 1 (unique) | Bootstrap `.env` | Accès total à toutes les fonctions d'administration |
| `ADMIN` | N | Promu par SUPERADMIN | Lecture/écriture sur les profils utilisateurs |
| `USER` | N | Auto-inscription | Usage standard de l'app |

Le rôle est stocké dans le champ `role` de la table `users` :
```
role ENUM('SUPERADMIN', 'ADMIN', 'USER') DEFAULT 'USER'
```

---

## 2. Bootstrap SuperAdmin

Le compte SuperAdmin est créé automatiquement au démarrage de l'API si il n'existe pas encore en base.

**Variables `.env` requises :**
```
SUPERADMIN_EMAIL=ipson@moulinga.com
SUPERADMIN_PASSWORD=<mot_de_passe_fort>
```

**Comportement au boot :**
1. L'API vérifie en base l'existence d'un user avec `role = 'SUPERADMIN'`
2. S'il n'existe pas → le crée avec l'email/password du `.env` (password hashé bcrypt)
3. S'il existe déjà → ne fait rien (idempotent)

**Contraintes :**
- Le SUPERADMIN ne peut pas s'auto-rétrograder
- Le SUPERADMIN ne peut pas être supprimé via l'API
- L'email SUPERADMIN est reservé : aucun autre compte ne peut s'inscrire avec cette adresse

---

## 3. Périmètre par rôle

### USER
- Créer / rejoindre des ligues
- Faire des pronostics
- Consulter les résultats, classements, badges
- Modifier son propre profil

### ADMIN
Tout ce que fait un USER, plus :
- Consulter la liste de tous les utilisateurs
- Modifier le profil d'un utilisateur (username, avatar, email)
- Suspendre / réactiver un compte utilisateur

### SUPERADMIN
Tout ce que fait un ADMIN, plus :
- **Gestion des compétitions** (cf. section 4)
- Promouvoir un USER en ADMIN
- Rétrograder un ADMIN en USER
- Modifier les paramètres globaux de l'application (à définir)

---

## 4. Gestion des compétitions

> `competitions.json` devient **obsolète**. Le SUPERADMIN est désormais la seule source de vérité sur les compétitions disponibles dans l'app.

### 4.1 Règles fondamentales sur les compétitions

> Ces règles sont **non-négociables** et s'appliquent partout dans l'app.

| Règle | Détail |
|---|---|
| **Saison courante uniquement** | L'app ne traite jamais les fixtures d'une saison passée ou future. Toute donnée hors saison courante est ignorée à l'import. |
| **Compétition terminée = non proposable** | Une compétition dont tous les fixtures sont passés et terminés ne peut pas être ajoutée. Elle n'apparaît pas dans les résultats de recherche. |
| **Durée de vie en base** | Une compétition terminée reste en base jusqu'au début de sa prochaine occurrence (nouvelle saison). Elle est alors re-synchronisée automatiquement. |
| **Dates obligatoires** | Toute compétition en base doit avoir une `season_start` et une `season_end`. Ces dates sont récupérées depuis AllSports à l'ajout. |

---

### 4.2 Recherche via AllSports API

Le SUPERADMIN recherche des compétitions depuis l'app. La recherche se fait en deux temps côté serveur.

**Étape 1 — Récupérer la liste des leagues :**
```
GET /{sport}/?met=Leagues&APIkey={key}
```
Retourne : `league_key`, `league_name`, `country_name`, `league_logo`

**Étape 2 — Qualifier le statut de chaque league :**

Pour chaque league (ou à la demande, au tap), interroger AllSports :
```
GET /{sport}/?met=Fixtures&leagueId={id}&from={aujourd'hui}&to={aujourd'hui + 365j}
```

| Résultat | Statut déduit | Affiché ? |
|---|---|---|
| Fixtures futurs présents + aucun dans le passé récent | `UPCOMING` | ✅ Oui |
| Fixtures futurs ET passés présents | `EN COURS` | ✅ Oui |
| Aucun fixture futur (tout est terminé) | `TERMINÉE` | ❌ Non |

- **`season_start`** = date du premier fixture retourné (ou premier fixture futur)
- **`season_end`** = date du dernier fixture retourné

**Affichage dans l'UI — chaque item de résultat :**
```
[Logo]  Nom de la compétition          [EN COURS]
        Pays                           Août 25 → Juin 26

[Logo]  Nom de la compétition          [À VENIR]
        Pays                           Juin 26 → Juil 26

[Logo]  Nom de la compétition          [DÉJÀ AJOUTÉE]
        Pays                           Août 25 → Juin 26
```

- Statut affiché sous forme de badge coloré : `EN COURS` (vert), `À VENIR` (bleu), `DÉJÀ AJOUTÉE` (gris)
- Dates affichées au format **Mois AA → Mois AA** (ex: "Août 25 → Juin 26")
- Les compétitions `TERMINÉE` sont **filtrées et jamais affichées**
- Champ de recherche textuelle filtre localement sur `league_name` et `country_name`

---

### 4.3 Ajout d'une compétition

**Déclencheur :** SUPERADMIN tape sur une compétition `EN COURS` ou `À VENIR` → modale de confirmation → confirme.

**Séquence :**
1. L'API crée l'entrée dans `ds_competitions` avec les données récupérées lors de la recherche :
   - `external_id` = `league_key` AllSports
   - `name` = `league_name`
   - `country` = `country_name`
   - `sport_id` = sport sélectionné
   - `is_live_tracked` = `true` (toujours)
   - `season_start` = date du premier fixture de la saison courante
   - `season_end` = date du dernier fixture connu de la saison courante
2. Le data-service déclenche un **backfill immédiat — saison courante uniquement** :
   - Plage : `season_start` → `season_end`
   - `GET /{sport}/?met=Fixtures&leagueId={id}&from={season_start}&to={season_end}`
   - Chaque fixture importé est classé : `FINISHED` / `LIVE` / `SCHEDULED`
   - Tout fixture hors de cette plage est ignoré
3. La compétition devient immédiatement disponible pour les ligues utilisateurs

**Résultat dans l'UI :** badge passe à `DÉJÀ AJOUTÉE`, bouton "Ajouter" devient "Supprimer".

### 4.4 Suppression d'une compétition

**Déclencheur :** SUPERADMIN appuie sur "Supprimer" sur une compétition déjà en base.

**Confirmation requise :** modale avec message explicite :
> "Supprimer [Nom de la compétition] ? Tous les matchs et pronostics associés seront définitivement supprimés."

**Séquence (cascade totale, dans cet ordre) :**
1. Suppression de tous les `predictions` liés aux fixtures de cette compétition
2. Suppression de tous les `ds_fixtures` liés à cette compétition
3. Suppression de toutes les entrées `league_competitions` liées
4. Suppression de la `ds_competition`

**Résultat :** suppression totale et définitive.

---

### 4.5 Liste des compétitions actives (écran admin)

Le SUPERADMIN dispose d'un écran listant toutes les compétitions actuellement en base :
- Logo, nom, sport, pays
- Dates de saison (format Mois AA → Mois AA)
- Nombre de fixtures en base
- Bouton supprimer

---

### 4.6 Synchronisation au démarrage du backend *(CRITIQUE)*

> **Les erreurs sur cette partie sont TOTALEMENT INACCEPTABLES.** Ce service doit être rigoureusement implémenté et testé.

**Principe :** à chaque démarrage du data-service, toutes les compétitions présentes en `ds_competitions` voient leur calendrier re-synchronisé depuis AllSports API.

**Déclenchement :** hook `onApplicationBootstrap` du data-service (après que tous les modules sont initialisés).

**Séquence pour chaque compétition en base :**
1. Vérifier que `season_start` et `season_end` sont renseignés
2. Appeler AllSports `met=Fixtures&leagueId={external_id}&from={season_start}&to={season_end}`
3. Pour chaque fixture retourné :
   - Si inexistant en base → créer (`SCHEDULED` / `LIVE` / `FINISHED`)
   - Si existant → mettre à jour le statut et les scores uniquement
   - Si `scheduled_at` hors de `[season_start, season_end]` → ignorer (garde-fou saison)
4. Logger le résultat par compétition : nb créés, nb mis à jour, nb ignorés, erreurs

**Règles de robustesse :**
- Si AllSports retourne une erreur pour une compétition → logger + continuer les suivantes (pas de crash global)
- Si AllSports retourne des fixtures d'une autre saison (détecté via `league_season`) → ignorer silencieusement
- Toutes les opérations sont des `upsert` (idempotent — relancer le sync ne crée pas de doublons)
- Le sync est exécuté en séquence (pas en parallèle) pour éviter de saturer l'API AllSports
- Un délai de 1s entre chaque compétition pour respecter les rate limits AllSports

**Vérifications à tester impérativement :**
- [ ] Fixture déjà en base non dupliqué après re-sync
- [ ] Fixture hors saison ignoré même si retourné par AllSports
- [ ] Erreur AllSports sur une compétition → les autres continuent
- [ ] Statut mis à jour correctement (SCHEDULED → FINISHED après un résultat)
- [ ] `season_start` / `season_end` null → compétition skippée avec warning, pas de crash

---

## 5. Gestion des utilisateurs (Admin)

Accessible au SUPERADMIN et aux ADMIN.

**Fonctionnalités :**
- Liste paginée de tous les utilisateurs (email, username, rôle, date d'inscription, statut)
- Recherche par email ou username
- Fiche détail utilisateur
- Modifier : username, email, avatar
- Suspendre / réactiver un compte (le user suspendu ne peut plus se connecter)
- **SUPERADMIN uniquement :** modifier le rôle (USER ↔ ADMIN)

---

## 6. Écrans mobile — Admin UI

L'UI admin est intégrée dans l'app mobile, accessible uniquement aux comptes `ADMIN` et `SUPERADMIN`. Un point d'entrée discret (icône ou menu caché) apparaît dans le profil si `role !== 'USER'`.

### Écran : AdminDashboard

Point d'entrée principal. Deux tuiles :
- **Compétitions** (SUPERADMIN uniquement)
- **Utilisateurs** (ADMIN + SUPERADMIN)

### Écran : AdminCompetitionsScreen *(SUPERADMIN)*

Deux onglets :

**Onglet "Actives"**
- Liste de toutes les compétitions en base
- Par sport (section headers : Football / Basketball / Tennis)
- Chaque item : logo, nom, pays, nb fixtures, toggle live, bouton supprimer
- Pull-to-refresh

**Onglet "Rechercher"**
- Sélecteur de sport (segmented control)
- Champ de recherche (filtre local, déclenché à 2 caractères min)
- Liste des résultats AllSports avec badge "Déjà ajoutée"
- Tap → modale de confirmation → ajout

### Écran : AdminUsersScreen *(ADMIN + SUPERADMIN)*

- SearchBar (email / username)
- FlatList paginée
- Chaque item : avatar, username, email, badge rôle, statut
- Tap → AdminUserDetailScreen

### Écran : AdminUserDetailScreen *(ADMIN + SUPERADMIN)*

- Affichage complet du profil
- Formulaire d'édition (username, email)
- Toggle "Suspendu"
- **SUPERADMIN uniquement :** sélecteur de rôle (USER / ADMIN)

---

## 7. Endpoints API

Tous les endpoints admin sont préfixés `/api/admin` et protégés par guard de rôle.

### Compétitions *(SUPERADMIN)*

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/admin/competitions` | Liste toutes les compétitions en base |
| `POST` | `/admin/competitions` | Ajoute une compétition + déclenche backfill |
| `DELETE` | `/admin/competitions/:id` | Supprime compétition + fixtures (cascade) |
| `PATCH` | `/admin/competitions/:id` | Modifie `is_live_tracked`, `season_end` |
| `GET` | `/admin/competitions/search?sport=&q=` | Recherche via AllSports API (`met=Leagues`) |

**POST `/admin/competitions` — body :**
```json
{
  "externalId": "152",
  "name": "Premier League",
  "country": "England",
  "sport": "FOOTBALL",
  "logoUrl": "https://...",
  "seasonStart": "2025-08-01",
  "seasonEnd": "2026-06-15"
}
```

### Utilisateurs *(ADMIN + SUPERADMIN)*

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/admin/users` | Liste paginée des utilisateurs |
| `GET` | `/admin/users/:id` | Détail d'un utilisateur |
| `PATCH` | `/admin/users/:id` | Modifie username, email, avatar, statut |
| `PATCH` | `/admin/users/:id/role` | Change le rôle *(SUPERADMIN uniquement)* |

---

## 8. Impact sur les modules existants

| Module | Impact |
|---|---|
| `competitions.json` | **Obsolète** — supprimé du projet. Le seed initial peut être remplacé par un script one-shot qui appelle `POST /admin/competitions` pour chaque compétition de l'ancienne liste |
| `seed-competitions.ts` | **Obsolète** — remplacé par le bootstrap SUPERADMIN + ajout manuel |
| `data-service/seed.ts` | À conserver pour le seed des sports (`ds_sports`), mais la partie compétitions/fixtures est remplacée par le flow admin |
| `SyncDailyConsumer` | Inchangé — continue à syncer toutes les compétitions présentes en `ds_competitions` |
| `LivescoreConsumer` | Inchangé — continue à filtrer par `is_live_tracked = true` |
| `BackfillService` | À étendre pour supporter le backfill à la demande d'une compétition unique (déclenché par `POST /admin/competitions`) et le sync au démarrage (cf. 4.6) |
| `ds_competitions` schema | Ajouter champ `season_start DATE NOT NULL` en complément de `season_end` |
| Auth module | Ajouter le champ `role` sur le modèle `User`, guard `RolesGuard`, décorateur `@Roles()` |
| Mobile — ProfileScreen | Ajouter point d'entrée admin si `role !== 'USER'` |

---

## Points ouverts

| # | Question | Décision |
|---|---|---|
| 1 | Que se passe-t-il pour les pronostics liés à des fixtures d'une compétition supprimée ? | **Supprimés en cascade** (décidé le 2026-05-16) |
| 2 | L'admin peut-il activer `is_live_tracked` sur n'importe quelle compétition ajoutée, ou seulement sur certains sports ? | **`is_live_tracked = true` par défaut sur toute compétition ajoutée** (décidé le 2026-05-16) |
| 3 | Le backfill à l'ajout couvre quelle plage de dates ? (saison courante seulement, ou tout l'historique disponible ?) | **Saison courante uniquement** — l'app ne traite jamais les saisons passées (décidé le 2026-05-16) |
