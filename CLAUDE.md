# PronoApp — Instructions Projet

## Architecture

- **Monorepo** NX + pnpm : `api/` (backend) + `mobile/` (React Native) + `data-service/` (live data)
- **Backend** : NestJS, port 3000, préfixe `/api`, Swagger à `/api-docs`
- **Base de données** : Neon PostgreSQL (eu-west-2 London), ORM Prisma 6.x
- **Auth** : JWT + Passport (Google, Microsoft, Apple OAuth)
- **Mobile** : React Native (iOS + Android), Hermes engine

## Infrastructure AWS (infra/)

- **Région** : eu-west-3 (Paris)
- **Instance** : t3.small (2 Go, crédits CPU `standard`, hors free tier — passée de t3.micro par US-096)
- **Compte AWS** : 588153325310 (l'ancien compte 813176029343 et l'IP 15.237.90.56 sont fermés)
- **Elastic IP** : 15.236.21.122
- **ECR** : 588153325310.dkr.ecr.eu-west-3.amazonaws.com/pronoapp-{api,data-service,web}
- **SSH** : `ssh -i ~/.ssh/pronoapp-key ec2-user@15.236.21.122`
- **Pile** : `/opt/matchflair` sur l'instance, `docker-compose.prod.yml` (redis, data-service, api, web, caddy)
- **Domaines** : `matchflair.app` (web), `api.matchflair.app`, `live.matchflair.app` (data-service)
- **AMI** : Amazon Linux 2023, volume root minimum 30 GB

## Firebase (Android)

- **App ID** : `1:860088209326:android:8b52e7695c1f3240b5023f`
- **Package** : `com.pronoapp.mobile`
- **SHA-1 release** (clé d'envoi `matchflair-upload`, `~/.matchflair/`, US-089) : `BA:44:1B:99:EC:AE:37:1E:E6:06:24:9B:65:B2:32:57:0E:5E:B1:47`
- **Distribution** : Google Play (US-090) ; Firebase App Distribution abandonné (US-089, reste du plugin : US-093)

## CI/CD (GitHub Actions)

5 workflows dans `.github/workflows/`. Les 3 déploiements (US-087) suivent la même séquence : tests du service →
OIDC AWS → Docker build → ECR push (`latest` + SHA du commit) → SSH : `compose pull <svc>` puis
`up -d --no-deps --wait <svc>` (rouge si le conteneur n'est pas sain). Un test rouge arrête tout avant AWS.
Un déploiement à la fois par service (`concurrency`, jamais annulé). Tous rejouables par `workflow_dispatch`.
Les services se déploient indépendamment, parfois en parallèle : **un commit qui ajoute une migration `ds` dont
l'API dépend se pousse en deux fois** (data-service d'abord, API ensuite), sinon l'API peut migrer avant le
data-service (ADR-009). Le data-service est sain ~15 s après son démarrage (US-119 : la synchronisation de démarrage tourne en tâche de
fond) : `start_period` 60 s, attente 165 s.

| Workflow | Trigger (push `main`) | Tests avant image |
|---|---|---|
| `ci.yml` | PR | lint + build |
| `deploy-api.yml` | `api/**`, `package.json`, `pnpm-lock.yaml`, `tsconfig.base.json`, `nx.json` | `nx test api` |
| `deploy-data-service.yml` | `data-service/**`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `nx.json` | `nx test data-service` (TestContainers) ; direct coupé ~15 s au redémarrage |
| `deploy-web.yml` | `web/**`, `libs/**`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.npmrc`, `tsconfig.base.json`, `nx.json` | tests `web` + libs partagées (TestContainers Redis) |
| `deploy-mobile.yml` | `mobile/**` (hors `ios/`) | Build AAB signé `matchflair-upload` → artefact GitHub |

Chaque workflow se déclenche aussi quand son propre fichier change.

### Accès AWS de la CI (OIDC, pas de clé)

Rôle `arn:aws:iam::588153325310:role/pronoapp-github-deploy` (`infra/ci.tf`), assumable seulement par
`repo:IbrahimaSal/pronoapp:ref:refs/heads/main`, droits limités au push vers les 3 dépôts ECR. L'instance tire les
images avec son propre rôle (lecture ECR). Dépôt privé sur GitHub Free : pas d'environnement protégé, le secret SSH
est lisible par un workflow de n'importe quelle branche.

### Secrets GitHub configurés (5)

| Secret | Rôle |
|---|---|
| `EC2_SSH_PRIVATE_KEY` | Clé de déploiement `matchflair-deploy` (`~/.matchflair/`), distincte de `~/.ssh/pronoapp-key` |
| `GOOGLE_SERVICES_JSON` | `google-services.json` du build Android (base64) |
| `RELEASE_KEYSTORE_BASE64` | Keystore de la clé d'envoi `matchflair-upload` (base64) |
| `KEYSTORE_PASSWORD` | Mot de passe du keystore |
| `KEY_PASSWORD` | Mot de passe de la clé `matchflair-upload` |

## Commandes utiles

```bash
# Deploy manuel d'un service (depuis la racine ; <svc> = api | data-service | web)
docker build --platform linux/amd64 -t 588153325310.dkr.ecr.eu-west-3.amazonaws.com/pronoapp-<svc>:latest -f <svc>/Dockerfile .
aws ecr get-login-password --region eu-west-3 | docker login --username AWS --password-stdin 588153325310.dkr.ecr.eu-west-3.amazonaws.com
docker push 588153325310.dkr.ecr.eu-west-3.amazonaws.com/pronoapp-<svc>:latest
ssh -i ~/.ssh/pronoapp-key ec2-user@15.236.21.122 "cd /opt/matchflair && docker compose -f docker-compose.prod.yml pull <svc> && docker compose -f docker-compose.prod.yml up -d --no-deps <svc>"

# Retour arrière d'un service vers une image précédente (<SVC>_TAG = API_TAG | DATA_SERVICE_TAG | WEB_TAG).
# Ne jamais écrire le tag dans .env : le déploiement CI suivant resterait sur l'ancienne version.
# API et data-service : pas de retour avant une migration Prisma appliquée depuis (le schéma ne recule pas).
# data-service : un retour arrière coupe aussi le direct ~15 s (redémarrage du conteneur).
aws ecr describe-images --region eu-west-3 --repository-name pronoapp-<svc> --query 'sort_by(imageDetails,&imagePushedAt)[].[imagePushedAt,imageTags]' --output text
ssh -i ~/.ssh/pronoapp-key ec2-user@15.236.21.122 "cd /opt/matchflair && <SVC>_TAG=<sha> docker compose -f docker-compose.prod.yml up -d --no-deps --wait <svc>"
# Retour à la dernière version : même commande sans <SVC>_TAG (latest)

# Build AAB release
cd mobile/android && ./gradlew bundleRelease

# Logs EC2
ssh -i ~/.ssh/pronoapp-key ec2-user@15.236.21.122 "cd /opt/matchflair && docker compose -f docker-compose.prod.yml logs --tail 200 api"
```

## Stratégie Git

- **main** = production (auto-deploy via CI/CD)
- Feature branches courtes → PR → merge main
- Pas de branche develop/staging pour l'instant

## Fichiers sensibles (ignorés par git)

- `.env`, `api/.env` — variables d'environnement
- `*.keystore` (sauf debug.keystore)
- `google-services.json`

## Conventions

- Docker : toujours `--platform linux/amd64` (Mac Apple Silicon → EC2 x86)
- Terraform : `$$` pour échapper `$` bash dans les templates
- Navigation dans le code : outil LSP (`documentSymbol`, `findReferences`, `incomingCalls`) avant de lire un fichier
  entier ; ripgrep pour le texte ; `docs/architecture/` pour la carte (mesure en cours : ticket de banc d'essai)
- API config mobile : `__DEV__` switch entre localhost (dev) et `https://api.matchflair.app` / `https://live.matchflair.app` (prod)

## Architecture documentée et formation

- `docs/architecture/` : vue d'ensemble, ADR (`adr/`), registre de dette, attributs de qualité, journal des revues.
  Un ADR n'est `Accepté` que par l'utilisateur ; une dette n'est inscrite qu'avec une preuve.
- `docs/learning/` : formation *Software Architecture: The Hard Parts*, fil rouge MatchFlair (`/formation-archi`).
- Skills : `/decision-archi`, `/adr`, `/revue-archi`, `/tests-acceptation` ; subagents `test-designer` et
  `code-reviewer` (`.claude/agents/`), appelés par `/implement`.
- **Modèles** : avant toute délégation à un sous-agent, appliquer `docs/ia/routage-modeles.md` (règle, modèle, effort,
  étiquette `[Rn]` en tête de description) et noter le résultat dans son journal. Ne jamais demander à
  l'utilisateur de changer le modèle du fil principal.
- **Sprints** : `docs/sprints/`, clôture par `/fin-sprint` (bilan, `/revue-archi`, `/revue-modeles`).

## Règle de travail — IMPORTANT

- **Ne jamais modifier le code sans demande explicite.** Par défaut, répondre uniquement par une analyse, une spec, ou une explication.
- **Les modifications de code sont déclenchées uniquement par des skills** (slash commands) que l'utilisateur invoque lui-même. Claude ne touche pas au code de son propre chef.
- **Ce que Claude peut faire librement** : lire le code, mettre à jour les specs (`docs/`), répondre à des questions, analyser, proposer.

## Rapports

- **Format** : HTML avec couverture, TOC, callouts colorés, diagrammes ASCII, tableaux, code blocks, badges
- **Dossier** : `~/Desktop/claude/`
- **Nommage** : `<sujet>-<date>.html`
- Générer uniquement quand demandé, même style à chaque fois

## Historique des sessions

| Date | Sujet | Rapport |
|---|---|---|
| 2026-02-08 | Déploiement AWS avec Terraform | `~/Desktop/claude/deploiement-aws-pronoapp-2026-02-08.html` |
| 2026-02-11 | Distribution Firebase & DevOps CI/CD | `~/Desktop/claude/distribution-firebase-devops-pronoapp-2026-02-11.html` |
| 2026-02-15 | Enrichissement Events, Live & Architecture Data Service | `~/Desktop/claude/enrichissement-events-live-architecture-pronoapp-2026-02-15.html` |
| 2026-02-19 | Spec fonctionnelle Data Service, EDA, providers API, budget | (pas de rapport généré) |
| 2026-02-19 | Implémentation data-service (4 sports WS), nettoyage combat sports | (pas de rapport généré) |
