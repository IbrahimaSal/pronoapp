# /commit — Commit lié à un ticket PronoApp

Committe les modifications stagées (index) avec un message conventionnel ancré sur le ticket en cours.

---

## Workflow

### 1. Identifier le ticket en cours
Lis `docs/backlog.md` et trouve le ticket marqué `🟡 En cours`. Si `$ARGUMENTS` est fourni (ex: `US-042`), utilise ce numéro.

### 2. Lire les changements stagés
```bash
git diff --cached --stat
git diff --cached
```
Si rien n'est stagé : STOP — afficher `Aucune modification stagée. Lance \`git add\` avant /commit.`

### 3. Déduire le type et le scope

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

### 4. Composer le message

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
feat(admin): add accordion sections with lazy loading to competition browser

Ref: US-015
```
```
fix(admin): derive competition status from season_end field over fixture aggregate

Prevents TERMINEE status when last-round fixtures are missing from DB.

Ref: BUG-042
```
```
chore(skills): add sport-data skill and update implement/chef-projet

Ref: US-015
```

### 5. Committer

```bash
git commit -m "$(cat <<'EOF'
<message complet>
EOF
)"
```

Afficher le hash du commit résultant.

---

## Ce que ce skill ne fait pas

- Il ne `git add` rien — uniquement l'index tel quel.
- Il ne push pas.
- Il ne modifie pas le backlog.
