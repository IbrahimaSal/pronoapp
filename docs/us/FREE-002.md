# FREE-002 — Purge de `.env` de l'historique git et nettoyage de `CLAUDE.md`

**Priorité** : P0 — bloquant avant toute publication
**Module(s)** : dépôt git, `CLAUDE.md`
**Statut** : 🔵 À faire
**Dépend de** : [FREE-001](./FREE-001.md)
**Story points** : 3
**Source** : plan d'action freelance (`dc/PLAN_ACTION_PROJETS.md`)

> En tant que propriétaire du dépôt, je veux qu'aucun fichier `.env` ne subsiste dans l'historique git et qu'aucune coordonnée d'infrastructure ne traîne dans les fichiers suivis, afin de pouvoir rendre le dépôt public sans rien exposer.

---

## Partie 1 — Purge de l'historique

Deux fichiers à retirer de tous les commits : `.env` et `api/.env`.

```bash
brew install git-filter-repo

# Travailler sur un clone dédié, jamais sur le répertoire de travail
cd ~/tmp
git clone --no-local /Users/ibrahimasall/projects/pronoapp pronoapp-clean
cd pronoapp-clean

git filter-repo --invert-paths --path .env --path api/.env

# Contrôle : plus aucun ajout de .env dans l'historique
git log --all --diff-filter=A --name-only --format='' | grep -E '(^|/)\.env$' || echo "historique propre"

# filter-repo retire le remote par sécurité, il faut le remettre
git remote add origin https://github.com/IbrahimaSal/pronoapp.git
git push --force --all
git push --force --tags
```

Ensuite, remplacer le répertoire de travail : soit re-cloner depuis GitHub, soit
`git fetch origin && git reset --hard origin/main` en ayant sauvegardé au préalable les
fichiers non commités (4 modifiés et 2 scripts non suivis, voir [FREE-007](./FREE-007.md)).

**Décision retenue** : réécrire l'historique plutôt que repartir d'un dépôt neuf avec un commit
initial écrasé. Les 149 commits étalés sur neuf mois sont une preuve de travail continu, c'est un
argument en entretien. Les perdre pour gagner une heure serait un mauvais arbitrage.

## Partie 2 — Nettoyage de `CLAUDE.md`

Le fichier est suivi par git et contient des coordonnées d'infrastructure qui n'ont rien à faire
dans un dépôt public :

| Donnée | Traitement |
|---|---|
| Identifiant du compte AWS (dans l'URL ECR) | Remplacer par `<AWS_ACCOUNT_ID>` |
| IP élastique de l'instance EC2 | Remplacer par `<API_HOST>`, d'autant qu'elle disparaît avec [FREE-003](./FREE-003.md) |
| Identifiant d'application Firebase | Remplacer par `<FIREBASE_APP_ID>` |
| Empreinte SHA-1 du keystore de release | Empreinte publique, mais sans intérêt dans le dépôt : à retirer |
| Chemin de la clé SSH | Remplacer par un chemin générique |

Les vraies valeurs vont dans une note locale non suivie, par exemple `.claude/infra.local.md`
ajoutée au `.gitignore`.

## Critères d'acceptation

- [ ] `git log --all --diff-filter=A --name-only --format='' | grep -E '(^|/)\.env$'` ne renvoie rien
- [ ] `git show 06fe588:.env` et `git show 5c2281d:api/.env` échouent
- [ ] Le dépôt distant a été force-pushé et le répertoire de travail local est réaligné
- [ ] Les 149 commits sont toujours présents (`git rev-list --count HEAD` reste du même ordre)
- [ ] `CLAUDE.md` ne contient plus d'identifiant de compte, d'IP, d'identifiant Firebase ni d'empreinte de keystore
- [ ] Les vraies valeurs sont conservées dans un fichier local ignoré par git
- [ ] `git grep -nE '[0-9]{12}|15\.237\.90\.56'` sur le dépôt ne renvoie rien
