# /implement — Orchestrateur PronoApp

Tu reçois un numéro de ticket (ex: `US-050`) et tu l'implémentes end-to-end en **7 phases / 3 gates**.

**Pas de fallback** : si un skill couche/domaine manque, STOP et demande sa création.

## Stack

NestJS (API 3000, data-service 3001) · Prisma 6 · PostgreSQL Neon · React Native Hermes · Next.js (web) · NX + pnpm (jamais npx) · Jest + Supertest.

## Skills mobilisés

| Phase | Skill principal | Complément si … |
|---|---|---|
| 1 Cadrage | — | `/test-strategy` si CRITIQUE/scoring/auth/idempotence ; `/sport-expert` si donnée sport |
| 2 DB | `/db-impl` | — |
| 3 Contrat | — | — |
| 4 Backend | `/back-impl` | `/api-guards` si auth/rôles |
| 5 Mobile | `/mobile-impl` | `/mobile-ui` si UI atomic fine |
| 5 bis Web | `/web-impl` | `frontend-design` si mise en page desktop ou textes |
| 6 Intégration | — | — |
| 7 Clôture | `/simplify`, `/commit`, `/validate` | `/security-review` si auth/admin |

---

## Phase 1 — Cadrage

1. Lire `docs/us/<TICKET>.md` → CA, modules, dépendances. Si dépendance non ✅ Terminée → STOP.
2. Lire les specs pertinentes (`docs/v2/scoring`, `screens/`, `supplement-specs`, `specs-admin-roles`).
3. **Plan d'implémentation** : phases impliquées + skills à invoquer + risques.
4. **Guide de test pré-rédigé (RDD)** : prérequis + étapes + résultats attendus. **Si tu ne peux pas l'écrire, la spec n'est pas mûre → STOP.**
5. `/test-strategy` si : CRITIQUE/INACCEPTABLE, evaluators/scoring, auth/guards, cascade BDD, idempotence.
6. Sport → `/sport-expert` (récupérer les features impossibles chez le provider actif — ne jamais les promettre).
7. Marquer 🟡 En cours dans le ticket + `backlog.md`.

## Phase 2 — DB

Invoquer `/db-impl` si schema/modèle/repo/seed structurel touché.

### 🚪 Gate 1
Diff schéma, nom migration, `migrate status` propre, repositories en place. Sinon sauter à Phase 3.

## Phase 3 — Contrat

1. DTOs back (`request.dto.ts` + `response.dto.ts`) avec `class-validator`.
2. Types de contrat dans `libs/shared/types` (`@matchflair/shared-types/<fichier>`), lus par le mobile et le web.
3. Section `## Contrat API` ajoutée à `docs/us/<TICKET>.md` (verbe + path + JSON ex. + codes erreur).
4. **Si le mobile consomme un nouveau champ d'un endpoint existant** (pas de nouvel endpoint) → lire le return type du service API + le mapping repo → service pour confirmer que le champ est bien émis. Une interface mobile peut déclarer un champ que l'API n'envoie jamais — TypeScript ne détecte pas ce désalignement.

### 🚪 Gate 2 (clé)
Contrat figé avant tout code service/écran. Casse silencieuse back↔mobile éliminée.

## Phase 4 — Backend

`/back-impl`. Si auth/guards/rôles → `/api-guards`. Curl de validation à la fin.

## Phase 5 — Mobile

`/mobile-impl`. Si atomic UI fine → `/mobile-ui`. **Vérification visuelle obligatoire** sur device (cf. `/mobile-impl`).

## Phase 5 bis — Web

Si le ticket touche l'app web : `/web-impl`. Mise en page desktop ou textes → `frontend-design`. **Vérification visuelle obligatoire** (cf. `/web-impl`).

## Phase 6 — Intégration end-to-end

Exécuter le **guide de test rédigé en Phase 1** — backend + mobile et/ou web lancés, utilisateur réel.

### 🚪 Gate 3
Tous les CA validés en condition réelle. Captures jointes. Aucun crash, aucun spinner infini. Divergence → retour à la phase concernée, pas de raccourci.

## Phase 7 — Clôture

1. `/simplify` (revue diff).
2. `/security-review` si auth/admin touché.
3. Ticket : `✅ Terminé` + CA cochés. `backlog.md` → section ✅ Terminés + date.
4. **Write-back mémoire** : si correction utilisateur ou convention non-évidente découverte, demander explicitement : « Veux-tu que j'enregistre X comme feedback/project memory ? »
5. `/commit`.

---

## Règles absolues

- **Aucun fallback "implémente directement"** — si un skill manque, STOP.
- **Pas de modification hors périmètre** — chaque diff trace à un CA.
- **Pas de commentaire qui paraphrase le code** (sauf invariant non-évident).
- **Docker** : `--platform linux/amd64`. **Imports** : alias TS, jamais `../../../`.
- **Cas limites** (boot sync rate-limit, race conditions live, cascade delete, migration table massive) : implémenter puis STOP et demander validation.

## Démarrage

Lis `docs/us/$ARGUMENTS.md`. À chaque transition de phase, signale :
> « ✅ Phase N terminée. On passe à Phase N+1 ? »

L'utilisateur peut interrompre entre 2 phases sans perdre le contexte.
