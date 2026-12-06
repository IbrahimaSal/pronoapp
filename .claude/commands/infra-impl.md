# /infra-impl — Couche infrastructure (Terraform, GitHub Actions, serveur de production)

Invoqué par `/implement` en **Phase 5 ter**, pour tout ticket qui touche `infra/`, `.github/workflows/`, `deploy/`,
les secrets GitHub ou l'instance EC2. Le reste du ticket (code applicatif) passe par les skills de couche habituels.

Ce skill donne une méthode et des règles, **jamais de syntaxe d'API** : fournisseur AWS de Terraform, actions GitHub
et Compose évoluent ; la version installée fait foi.

## Méthode

1. **Relever l'existant**, en lectures parallèles : `infra/*.tf` (version du fournisseur dans `main.tf` et
   `.terraform.lock.hcl`), `.github/workflows/`, `deploy/` (`docker-compose.prod.yml`, `Caddyfile`, scripts),
   `CLAUDE.md` § Infrastructure et CI/CD. Réutiliser les conventions en place (nommage `${var.project_name}-…`,
   sorties dans `outputs.tf`, variables d'environnement des workflows).
2. **Constater l'état réel avant de changer quoi que ce soit** : `terraform plan` doit dire « No changes » ; sinon la
   dérive est signalée à l'utilisateur avant toute modification. Côté AWS et GitHub : lister ce qui existe déjà
   (`aws iam list-…`, `gh secret list`, `gh variable list`, `gh api repos/<repo>/environments`).
3. **Lire la doc de la version utilisée** pour chaque ressource Terraform et chaque action GitHub du plan : page du
   registre Terraform pour la version du fournisseur, README de l'action à l'étiquette référencée. Citer dans le
   compte rendu les pages lues. Jamais d'entrée, de sortie ou d'argument deviné.
4. **Planifier, avant de coder**, un tableau : ressource ou fichier, changement, effet en production (redémarrage,
   coupure, aucun), retour arrière, CA couverts. Toute action sur la production est listée avec son ordre.
5. **Coder**, puis relire le diff avec les règles ci-dessous. Chaque écart corrigé ou justifié par écrit.
6. **Vérifier** (§ Vérification), puis appliquer en production dans l'ordre du plan.

## Règles du projet

- **Région `eu-west-3`, compte `588153325310`**. L'ancien compte (`813176029343`) et l'IP `15.237.90.56` sont fermés :
  ils ne doivent apparaître nulle part.
- **State Terraform local** (`infra/terraform.tfstate`, ignoré par git) : une seule personne applique à la fois ;
  jamais de `-lock=false` pour un `apply`. Garder une copie datée du state avant un `apply` qui touche l'IAM ou
  l'instance.
- **`plan` avant `apply`, toujours** : lire le plan entier ; un `destroy` ou un remplacement non prévu au plan du
  ticket bloque l'`apply`. Templates : `$$` pour échapper `$` bash.
- **Moindre privilège** : un rôle par usage, une politique dédiée avec les actions et les ARN exacts ; pas de
  politique gérée AWS large (`PowerUser`, `FullAccess`) ; pas de `*` en ressource sauf si l'action l'exige
  (ex. `ecr:GetAuthorizationToken`). Preuve par `aws iam simulate-principal-policy` (autorisé **et** refusé).
- **Pas de clé AWS longue durée pour la CI** : OIDC GitHub, condition `StringEquals` sur `aud` et `sub`, sans joker.
- **Secrets** : jamais dans le dépôt, jamais affichés dans une sortie de commande, un journal ou un compte rendu.
  `gh secret set <NOM> < fichier` (ou depuis un pipe) ; jamais la valeur en argument de ligne de commande.
  Les valeurs non secrètes (ARN, région) vont en `env:` du workflow ou en variable GitHub.
- **Workflows** :
  - `permissions:` minimales déclarées en tête (`contents: read`, `id-token: write` seulement si OIDC) ;
  - tests du service **avant** toute authentification AWS ;
  - `concurrency` par service, sans annuler un déploiement en cours ;
  - `paths` = tout ce que copie le Dockerfile du service (vérifier les `COPY`) + le fichier du workflow ;
  - `workflow_dispatch` pour pouvoir rejouer ;
  - Docker `--platform linux/amd64`, image étiquetée `latest` + SHA complet ;
  - actions référencées à une étiquette dont la version est vérifiée sur leur page, pas devinée.
- **Déploiement sur l'instance** : un seul service par commande, `pull <svc>` puis `up -d --no-deps` en attendant
  l'état sain ; ordre data-service puis API quand une migration `ds` est en jeu (ADR-009) ; jamais `deploy/update.sh` depuis la CI (il tire toute la pile). Si le `Caddyfile` change : `caddy reload`,
  pas de redémarrage de Caddy.
- **Fichiers du serveur** (`/opt/matchflair`) : comparer à `HEAD` avant d'écraser, garder une copie `.bak-<ticket>`.
- **Push sur `main`** : accord explicite de l'utilisateur. Un push qui touche `data-service/` coupe le direct
  ~15 s (redémarrage du conteneur, US-119) ; un push qui touche `mobile/` ou `deploy-mobile.yml` lance un build AAB.
- **pnpm uniquement**, jamais `npx`.

## Bonnes pratiques (relecture obligatoire, étape 5)

| # | Règle | Pourquoi | Signe d'écart |
|---|---|---|---|
| 1 | Une ressource IAM par usage | Révoquer l'un sans casser l'autre | Rôle de l'instance réutilisé par la CI |
| 2 | Confiance OIDC limitée au dépôt et à la référence | Une autre branche ou un fork ne doit pas l'assumer | `StringLike`, `*` dans `sub` |
| 3 | Étapes d'un workflow ordonnées du moins au plus risqué | Un échec précoce ne laisse rien en production | Authentification avant les tests |
| 4 | Échec visible si le service n'est pas sain | Un vert doit vouloir dire « en ligne » | `up -d` sans attente de santé |
| 5 | Script SSH avec `set -e` | Une commande en échec ne passe pas inaperçue | Script sans arrêt sur erreur |
| 6 | Pas d'interpolation `${{ }}` de données non fiables dans `run:` | Injection de commande | Titre de PR, nom de branche dans un script |
| 7 | Retour arrière possible sans rebuild | Incident en production | Image seulement `latest` |
| 8 | Changement Terraform additif quand c'est possible | Pas de recréation d'instance | `ForceNew` sur l'instance ou l'EIP |
| 9 | Sorties Terraform pour ce que la CI ou la doc consomment | Pas d'ARN recopié à la main | ARN tapé en dur sans sortie |
| 10 | Documentation à jour dans le même ticket | `CLAUDE.md` est la carte de l'infra | Secret ou workflow ajouté sans ligne dans `CLAUDE.md` |

## Vérification (BLOQUANT)

1. **Terraform** : `terraform fmt -check`, `terraform validate`, `terraform plan` lu en entier (nombre d'ajouts,
   modifications, destructions conforme au plan du ticket).
2. **Workflows** : `actionlint` via Docker (`rhysd/actionlint`, étiquette vérifiée sur sa page), sans erreur ;
   `git grep` des identifiants obsolètes vide.
3. **Scripts shell** : `bash -n`.
4. **En production**, après application : preuve par commande pour chaque CA (run GitHub Actions et statut de chaque
   étape, `aws …`, `docker inspect` sur l'instance). Une commande non exécutée est déclarée non exécutée.

## Sortie de phase

- Étapes 1 à 6 faites : plan avec effets en production, pages de doc citées, relecture écrite.
- `terraform plan` après `apply` : « No changes ».
- `git diff | grep -E 'npx|813176029343|15\.237\.90\.56'` vide ; aucun secret dans le diff ni dans les sorties.
- `CLAUDE.md` à jour (infra, secrets, workflows, commandes).
