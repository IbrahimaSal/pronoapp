# /commit — Commit lié à un ticket PronoApp

Stage les fichiers liés au ticket en cours et committe en conventional commit.

**Usage** : `/commit` (ticket 🟡 En cours) ou `/commit US-042`.

## Workflow

1. **Identifier le ticket** : `$ARGUMENTS` si fourni, sinon ticket marqué `🟡 En cours` dans `docs/us/backlog.md`. Extraire numéro + modules.
2. **Lister les modifs** : `git status --short`. Ignorer `node_modules/`, `*.log`, `dump.rdb`, `.kotlin/`.
3. **Sélectionner** les fichiers dont le chemin contient un des modules du ticket. Toujours inclure `docs/us/backlog.md` et `docs/us/<TICKET>.md`. En cas de doute : inclure plutôt qu'exclure. Si aucun match → STOP, demander confirmation manuelle.
4. **Stager** : `git add <fichiers>`. Afficher la liste.
5. **Composer le message** (format ci-dessous).
6. **Committer** via heredoc.

## Format conventional

```
<type>(<scope>): <description impérative, ≤50c, minuscules, sans point final>

<corps optionnel, ≤3 lignes — seulement si plusieurs changements méritent d'être listés>

Ref: <US-XXX | BUG-XXX>
```

### Types

| Situation | Type |
|---|---|
| Nouvelle feature | `feat` |
| Bug fix | `fix` |
| Refactor sans changement comportemental | `refactor` |
| Tests | `test` |
| Config / CI / scripts | `chore` |
| Docs / specs | `docs` |

### Scopes

Déduit du module le plus représentatif :

| Fichiers | Scope |
|---|---|
| `api/src/modules/admin/` | `admin` |
| `api/src/modules/scoring/` | `scoring` |
| `api/src/modules/predictions/` | `predictions` |
| `api/src/modules/events/` | `events` |
| `api/src/modules/auth/` | `auth` |
| `data-service/` | `data-service` |
| `mobile/src/` | `mobile` |
| `.claude/commands/` | `skills` |
| `docs/` | `docs` |
| Mixte API + mobile | `api,mobile` |

## Règles

- Description : **impératif**, **minuscules**, pas de point final.
- Ne pas nommer les fichiers dans la description — décrire le comportement.
- Toujours `Ref:` en bas.

## Hors scope

Ne pousse pas. Ne modifie pas `backlog.md` (sauf s'il est dans les fichiers du ticket).
