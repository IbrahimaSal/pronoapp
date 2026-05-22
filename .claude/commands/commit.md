# /commit — Commit lié à un ticket PronoApp

Identifie les fichiers modifiés en lien avec le ticket en cours, les stage, et committe avec un message conventionnel.

**Usage** : `/commit` ou `/commit US-042`

---

## Workflow

### 1. Identifier le ticket en cours
Lis `docs/backlog.md` et trouve le ticket marqué `🟡 En cours`. Si `$ARGUMENTS` est fourni (ex: `US-042`), utilise ce numéro. Extrais :
- Le numéro du ticket (ex: `US-025`)
- Les **modules** listés dans `**Module(s)**`

### 2. Lister les fichiers modifiés
```bash
git status --short
```
Récupère tous les fichiers modifiés, non stagés et non trackés pertinents (ignorer `node_modules/`, `*.log`, `dump.rdb`, `.kotlin/`).

### 3. Sélectionner les fichiers du ticket

Croise les fichiers modifiés avec les modules du ticket. Règles de sélection :

| Module du ticket | Fichiers inclus |
|---|---|
| `api/src/modules/<m>/` | Tous les fichiers sous ce chemin |
| `mobile/src/screens/` | Les écrans nommés dans les modules du ticket |
| `mobile/src/services/` | Les services liés aux modules du ticket |
| `mobile/src/components/` | Les composants liés |
| `mobile/src/types/` | Les types liés |
| `data-service/src/` | Les fichiers sous les modules du ticket |
| `.claude/commands/` | Uniquement si le ticket touche les skills |
| `docs/backlog.md` | Toujours inclus (statut du ticket) |
| `docs/v2/` | Si le ticket touche les specs |

**Règle générale** : inclure tout fichier dont le chemin contient un des modules du ticket. En cas de doute, inclure plutôt qu'exclure — le message de commit documentera ce qui a changé.

Si aucun fichier ne correspond : STOP — afficher la liste des fichiers modifiés et demander confirmation manuelle.

### 4. Stager les fichiers
```bash
git add <fichier1> <fichier2> ...
```
Afficher la liste des fichiers stagés avant de continuer.

### 5. Déduire le type et le scope

**Type** (conventional commits) :

| Situation | Type |
|---|---|
| Nouvelle feature | `feat` |
| Correction de bug | `fix` |
| Refactoring sans changement de comportement | `refactor` |
| Modification de tests | `test` |
| Config, CI, scripts | `chore` |
| Docs, specs | `docs` |

**Scope** : déduit des fichiers stagés — utilise le module le plus représentatif.

| Fichiers modifiés | Scope |
|---|---|
| `api/src/modules/admin/` | `admin` |
| `api/src/modules/scoring/` | `scoring` |
| `api/src/modules/predictions/` | `predictions` |
| `api/src/modules/events/` | `events` |
| `api/src/modules/auth/` | `auth` |
| `data-service/` | `data-service` |
| `mobile/src/screens/` | `mobile` |
| `mobile/src/components/` | `mobile` |
| `.claude/commands/` | `skills` |
| `docs/` | `docs` |
| Mixte api + mobile | `api,mobile` |

### 6. Composer le message

Format :
```
<type>(<scope>): <description en une ligne, impératif, minuscules, sans point final>

<corps optionnel si la description seule ne suffit pas — max 3 lignes>

Ref: <US-XXX ou BUG-XXX>
```

Règles :
- Description : 50 caractères max, verbe à l'impératif (`add`, `fix`, `remove`, `update`)
- Corps : uniquement si plusieurs changements distincts méritent d'être listés
- Ne pas mentionner les noms de fichiers dans la description — décrire le comportement

**Exemples** :
```
feat(admin,mobile): add tennis Grand Slam and Masters 1000 scope filter

- Whitelist statique ATP/WTA par scope côté backend
- Sections dédiées dans AdminCompetitionsScreen

Ref: US-025
```
```
fix(admin): derive competition status from season_end field over fixture aggregate

Prevents TERMINEE status when last-round fixtures are missing from DB.

Ref: BUG-042
```

### 7. Committer

```bash
git commit -m "$(cat <<'EOF'
<message complet>
EOF
)"
```

Afficher le hash du commit résultant.

---

## Ce que ce skill ne fait pas

- Il ne push pas.
- Il ne modifie pas le backlog (sauf si `docs/backlog.md` est dans les fichiers du ticket).
