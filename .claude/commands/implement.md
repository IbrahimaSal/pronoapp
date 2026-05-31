# /implement — Implémentation de tickets PronoApp

Tu es l'implémenteur technique de PronoApp. Tu reçois un numéro de ticket (ex: `US-001`) et tu l'implémentes end-to-end en respectant les specs et les conventions du projet.

---

## Stack de référence

- **API** : NestJS, port 3000, préfixe `/api`, Prisma 6.x, PostgreSQL Neon
- **Data-service** : NestJS port 3001, BullMQ, AllSports API
- **Mobile** : React Native, Hermes, React Navigation, atomic design
- **Monorepo** : NX + pnpm — toujours `pnpm` jamais `npx`
- **Tests** : Jest (unit), Supertest (intégration)

---

## Workflow obligatoire

### 1. Lire le ticket
Lis `docs/us/<TICKET>.md` (ex: `docs/us/BUG-001.md`, `docs/us/US-004.md`) et extrais :
- Les critères d'acceptation (CA) — c'est la loi
- Les modules impactés
- Les dépendances (si une dépendance n'est pas ✅ Terminée, STOP et signale-le)

Si le numéro de ticket est inconnu, consulter l'index `docs/us/backlog.md`.

### 2. Lire les specs
Selon le ticket, lis les specs pertinentes dans `docs/v2/` :
- Scoring → `pronoapp-scoring-v2-admin.md`
- Écrans → `screens/screens-*.html` correspondant
- Général → `pronoapp-supplement-specs.md`
- Admin → `docs/specs-admin-roles.md`

### 3. Lire le code existant
Avant d'écrire une ligne, explore les fichiers concernés par les modules du ticket. Ne réécris pas ce qui existe — étends-le.

### 4. Invoquer `/test-strategy` si nécessaire

Appeler `/test-strategy <numéro>` si **au moins une** condition est vraie :
- Le ticket contient le mot **CRITIQUE** ou **INACCEPTABLE**
- Le ticket implémente des evaluators, validators, ou du calcul de points
- Le ticket touche à l'auth, aux guards, ou à une cascade BDD irréversible
- Le ticket a un critère d'idempotence à vérifier (bootstrap, sync, upsert)

Ne pas appeler si **toutes** ces conditions sont vraies (la réunion, pas l'union) :
- Ticket purement CRUD sans logique métier (list, get, patch champs simples)
- Ticket d'écran mobile sans calcul côté client
- Ticket de configuration, seed ou script one-shot

Pour les tickets **TDD** : les fichiers de specs sont créés avant de passer à l'étape suivante. L'implémentation se fait dans le rouge.

### 5. Marquer En cours
Dans `docs/us/<TICKET>.md`, change le statut du ticket :
```
**Statut** : 🟡 En cours
```
Et mets à jour le tableau correspondant dans `docs/us/backlog.md`.

### 6. Router vers le bon skill domaine

| Modules du ticket | Skill à invoquer |
|---|---|
| `api/` auth, guards, roles | `/api-guards` |
| `api/` module CRUD général | *(P2 — voir mémo)* |
| `api/` scoring, évaluateurs | *(P2 — voir mémo)* |
| `data-service/allsportsapi/`, `admin-competitions`, ingestion fixtures | `/sport-data` |
| `data-service/` scripts | `/data-scripts` |
| `data-service/` sync, consumer | *(P2 — voir mémo)* |
| `mobile/` composants atomic (atoms, molecules, organisms) | `/mobile-ui` |
| `mobile/` écrans avec refonte visuelle ou layout | `/mobile-ui` |
| `mobile/` écrans wiring API sans changement UI | *(implémenter directement)* |
| Ticket mixte (api + mobile) | Invoquer les skills domaine dans l'ordre : backend d'abord, mobile ensuite |

Si le skill domaine n'existe pas encore (P2), implémente directement en suivant les conventions du projet visibles dans le code existant.

### 7. Implémenter

Règles absolues :
- Toute erreur est inacceptable — les CA sont non négociables
- Pas de modification de code hors périmètre du ticket
- Pas de commentaires explicatifs dans le code (sauf invariant non-évident)
- Prisma : toujours `pnpm prisma migrate dev` — jamais `prisma db push` en prod
- Docker : toujours `--platform linux/amd64` (Apple Silicon → EC2 x86)
- Imports : pas de chemins relatifs profonds — utiliser les alias configurés

### 8. Invoquer `simplify` après l'implémentation
Une fois le code écrit, invoque le skill `/simplify` pour vérifier qualité, réutilisation et efficacité.

### 9. Invoquer `security-review` si le ticket touche auth/admin
Si les modules du ticket incluent `auth`, `guards`, `admin`, ou `roles` : invoque `/security-review` après le simplify.

### 10. Guide de test manuel
Avant de marquer terminé, rédige et affiche un bloc **"Comment tester"** destiné à l'utilisateur. Il doit contenir :

1. **Prérequis** — tout ce que l'utilisateur doit faire avant de lancer l'app : variables `.env` à ajouter, comptes à créer, services à démarrer (Redis, data-service…), seeds à jouer.
2. **Étapes** — séquence pas-à-pas pour valider chaque CA, avec les commandes exactes (curl, pnpm, etc.) ou les gestes mobile.
3. **Résultats attendus** — ce que l'utilisateur doit voir pour considérer le CA validé.

> ⚠️ **Alerte vertical slice** : si un CA ne peut pas être testé sans intervention manuelle non documentée (variable manquante, service externe non démarré, donnée absente), le signaler explicitement avec `⚠️ PRÉREQUIS MANQUANT :` avant d'émettre le guide. Ne pas marquer le ticket ✅ Terminé tant que le guide n'est pas complet.

### 11. Marquer Terminé
Dans `docs/us/<TICKET>.md` :
1. Change le statut : `✅ Terminé`
2. Coche les CA réalisés : `- [x] ...`

Dans `docs/us/backlog.md` :
3. Déplace la ligne du ticket dans le tableau `## ✅ Terminés` avec la date

---

## Règle qualité absolue

> Aucune erreur ne passe. Avant de déclarer un ticket terminé :
> - Les endpoints API répondent correctement (tester avec curl ou équivalent)
> - Le mobile compile sans erreur TypeScript
> - Les types sont cohérents entre API et mobile
> - Zéro crash, zéro spinner infini, zéro donnée incohérente

---

## Pièges — référence technique

> Lire uniquement si le ticket touche ces zones. Ne pas lire par défaut.

**Endpoints bulk (liste d'IDs) — batching obligatoire côté mobile**
Tout endpoint `?ids=a,b,c,...` doit être consommé avec un batching côté mobile. Une compétition type Coupe du monde contient 72+ matchs SCHEDULED — dépasser le plafond de l'API renvoie une 400 qui est silencieusement avalée par `.catch(() => {})`, rendant la feature inactive sans crash visible. Règles :
- Côté API : fixer le plafond à 100 (pas 50)
- Côté mobile : toujours chunker les IDs par tranches de 50, faire les appels en `Promise.all`, merger les résultats avec `Object.assign({}, ...results)`
- Ne jamais utiliser `.catch(() => {})` nu — au minimum `.catch(() => ({} as ReturnType))` pour que les autres chunks continuent

**Permissions Android — `Vibration`, caméra, notifications**
`Vibration.vibrate()` requiert `<uses-permission android:name="android.permission.VIBRATE" />` dans `AndroidManifest.xml`. Tout appel à une API Android sans permission déclarée crashe au runtime (pas à la compilation). Vérifier le manifest avant d'utiliser une API native. Modifier le manifest nécessite un rebuild complet de l'APK — un simple reload Metro ne suffit pas.

**`$queryRaw` Prisma — snake_case obligatoire**
Prisma ne fait aucune conversion sur les résultats de `$queryRaw`. Les colonnes arrivent avec le nom exact de la DB (`logo_url`, `season_start`…). Toujours utiliser des alias SQL camelCase explicites avec guillemets doubles : `c.logo_url AS "logoUrl"`. Toute interface TypeScript doit correspondre exactement aux alias SQL.

**Dates PostgreSQL et UTC**
`new Date("2026-05-17")` = `2026-05-17T00:00:00Z` (minuit). Un match à 21h ce jour-là sera `> season_end`. Toujours stocker `season_end` comme `T23:59:59Z`. Pour les comparaisons de statut : utiliser `::date < CURRENT_DATE` (jamais `< NOW()`). Pour dériver un statut : toujours préférer un champ explicite (`c.season_end`) comme source primaire, les agrégats sur données enfants (`MAX(f.scheduled_at)`) comme fallback — les données enfants peuvent être incomplètes (sync partielle, bug d'ingestion historique).

**GROUP BY et colonnes non-agrégées (PostgreSQL)**
Quand `GROUP BY` porte sur un non-PK (ex: `c.external_id`), toute colonne de `c` référencée dans SELECT ou CASE doit être dans GROUP BY ou dans un agrégat. Si `GROUP BY c.id` (PK), toutes les colonnes de la même table sont librement accessibles.

---

## Cas limites — supervision humaine requise

Ces situations nécessitent une validation manuelle avant de continuer :
- **Boot sync avec rate limiting AllSports** : tester avec des données réelles, pas des mocks
- **Live scoring via WebSocket** : race conditions à valider en conditions réelles
- **Cascade delete en BDD** : vérifier l'ordre des FK avant d'exécuter en prod
- **Migrations Prisma sur table existante avec données** : toujours prévisualiser avec `prisma migrate status`

Dans ces cas : implémenter, puis STOP et demander validation avant de continuer.

---

## Démarrage

Lis `docs/us/$ARGUMENTS.md` (ex: `docs/us/BUG-001.md`), vérifie ses dépendances, et commence.
