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
- **Elastic IP** : 15.237.90.56
- **ECR** : 813176029343.dkr.ecr.eu-west-3.amazonaws.com/pronoapp-api
- **SSH** : `ssh -i ~/.ssh/pronoapp-key ec2-user@15.237.90.56`
- **AMI** : Amazon Linux 2023, volume root minimum 30 GB

## Firebase (Android)

- **App ID** : `1:860088209326:android:8b52e7695c1f3240b5023f`
- **Package** : `com.pronoapp.mobile`
- **SHA-1 release** : `1A:FA:38:7E:74:DB:37:DA:C4:98:D5:A1:30:46:E4:F2:6A:64:85:B2`
- **Distribution** : Firebase App Distribution, groupe "testers"

## CI/CD (GitHub Actions)

3 workflows dans `.github/workflows/` :

| Workflow | Trigger | Actions |
|---|---|---|
| `ci.yml` | PR | lint + build |
| `deploy-api.yml` | push main (si `api/` modifié) | Docker build → ECR push → SSH deploy EC2 |
| `deploy-mobile.yml` | push main (si `mobile/` modifié) | Build APK → Firebase App Distribution |

### Secrets GitHub configurés (9)

`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `EC2_SSH_PRIVATE_KEY`,
`GOOGLE_SERVICES_JSON`, `RELEASE_KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`,
`KEY_PASSWORD`, `FIREBASE_APP_ID`, `FIREBASE_SERVICE_ACCOUNT_JSON`

## Commandes utiles

```bash
# Deploy manuel API (depuis la racine)
docker build --platform linux/amd64 -t 813176029343.dkr.ecr.eu-west-3.amazonaws.com/pronoapp-api:latest -f api/Dockerfile .
aws ecr get-login-password --region eu-west-3 | docker login --username AWS --password-stdin 813176029343.dkr.ecr.eu-west-3.amazonaws.com
docker push 813176029343.dkr.ecr.eu-west-3.amazonaws.com/pronoapp-api:latest
ssh -i ~/.ssh/pronoapp-key ec2-user@15.237.90.56 "./deploy.sh"

# Build APK release
cd mobile/android && ./gradlew assembleRelease

# Logs EC2
ssh -i ~/.ssh/pronoapp-key ec2-user@15.237.90.56 "docker logs pronoapp-api"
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
- API config mobile : `__DEV__` switch entre localhost (dev) et 15.237.90.56 (prod)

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
