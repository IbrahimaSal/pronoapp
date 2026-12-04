# FREE-007 — Hygiène du dépôt et péremption des spécifications

**Priorité** : P2
**Module(s)** : dépôt git, `docs/`
**Statut** : 🔵 À faire
**Dépend de** : —
**Story points** : 2
**Source** : plan d'action freelance (`dc/PLAN_ACTION_PROJETS.md`)

> En tant que lecteur du dépôt, je veux que l'état du code et celui des spécifications concordent, afin de ne pas douter de la fiabilité de l'ensemble.

---

## Constat (audit du 11 novembre 2026)

Dernier commit le 3 juillet 2026. L'état est propre, la reprise est rapide, mais quatre points
sautent aux yeux d'un lecteur attentif.

### 1. Fichiers en attente

```
 M docs/us/.obsidian/workspace.json
 M package.json
?? data-service/src/scripts/seed-prod-players.ts
?? data-service/src/scripts/rollback-prod-players.ts
```

Les deux scripts de seed de joueurs en production sont référencés dans les scripts de `package.json`
(`data-service:seed-prod-players` et son rollback) mais ne sont pas suivis par git : le dépôt est donc
incohérent pour quiconque le clone. À commiter ou à retirer de `package.json`.
`docs/us/.obsidian/` relève de la configuration locale d'Obsidian : à ajouter au `.gitignore`.

### 2. Branches à trancher

| Branche | Sort à décider |
|---|---|
| `feat/live-api-v2-allsports` (locale et distante) | Héritée de l'ancien fournisseur de données, remplacé en juin 2026. À supprimer si tout est mergé |
| `origin/fusion-mobile-authentication` | Vérifier si elle contient encore du travail non mergé |
| `origin/init-config` | Idem |

### 3. Spécifications périmées

Les quatre fichiers de specs datent de mai 2026 et décrivent encore **trois sports** et l'ancien
fournisseur. Le code, lui, est passé au football seul avec football-data.org et The Odds API
(US-051 à US-055, juin 2026). Le schéma Prisma le confirme : l'énumération `SportType` ne contient
plus que `FOOTBALL`.

| Fichier | Incohérence |
|---|---|
| `docs/specs-fonctionnelles.md` | « Sports couverts : Football, Basketball, Tennis », 42 compétitions, statut « branche `feat/live-api-v2-allsports` en cours de merge » |
| `docs/specs-techniques-data-service.md` | Décrit l'intégration AllSports comme source de données |
| `docs/sync-results-specification.md` | Idem, avec le quota de l'ancien fournisseur |
| `docs/specs-techniques-api.md` | Routes et modules à revérifier |

Le plus économique n'est pas de tout réécrire mais d'ajouter en tête de chaque fichier un bandeau
de version : ce qui a changé, à quelle date, et où est la source de vérité. Un document daté et
assumé est crédible ; un document qui se contredit silencieusement ne l'est pas.

### 4. `SPRINT`/backlog

`docs/us/backlog.md` est à jour au 24 juin 2026. Le compteur annonce « Dernier BUG : BUG-020 »
alors que `BUG-021.md` existe. À corriger au passage.

## Critères d'acceptation

- [ ] `git status` est propre sur le dépôt
- [ ] Les deux scripts de seed sont commités, ou leurs entrées retirées de `package.json`
- [ ] `.obsidian/` est ignoré par git
- [ ] Les branches obsolètes sont supprimées, en local et sur le remote
- [ ] Les quatre fichiers de specs portent un bandeau de version en tête, daté, qui signale le changement de fournisseur et le périmètre football
- [ ] Le compteur de `backlog.md` est corrigé
