# Roadmap Cloud - PronoApp

## Strategie : Hybride (Neon + AWS)

---

## Phase 0 : Dev local containerise [FAIT]

### Ce qui a ete fait

1. **Docker Compose** → Backend complet containerise
   - PostgreSQL 16 (port 5433 pour eviter conflit avec PG local)
   - Redis 7 (Pub/Sub)
   - API NestJS (build multi-stage)
   - pgAdmin + Redis Commander (profil `tools`)

2. **Dockerfile optimise**
   - Build multi-stage (builder + production)
   - User non-root (securite)
   - Entrypoint avec `prisma db push` automatique au demarrage
   - Healthcheck intelligent (accepte HTTP 401)

3. **Makefile** → Commandes de dev
   - `make start-docker-ios` / `make start-docker-android`
   - `make start-local-ios` / `make start-local-android`
   - `make stop` pour tout arreter

### Decisions techniques

| Decision | Raison |
|----------|--------|
| Mobile non containerise | React Native = app native, necessite Xcode/Android SDK, Docker inutile |
| `prisma db push` au lieu de migrations | Pas de dossier migrations existant, suffisant pour le dev |
| Port PG 5433 en externe | Conflit avec PostgreSQL local sur 5432 |
| Nginx reporte a la Phase 1 | Inutile en local (pas de SSL, pas de domaine). A ajouter au deploiement AWS |

### A faire avant Phase 1

- [ ] Tester le flow complet mobile + backend Docker (register, login, navigation)
- [ ] Passer de `prisma db push` a des migrations versionnees (`prisma migrate dev`)
- [ ] Nettoyer le `.env` (interpolation `${VAR}` non supportee par Prisma/dotenv)

---

## Phase 1 : Deploiement initial

### Etape 1.1 : Compte AWS + fondations

1. **Compte AWS** → Creer un compte (free tier 12 mois)
   - Activer MFA sur le root account
   - Creer un user IAM admin (ne jamais utiliser le root)
   - Configurer AWS CLI (`aws configure`)

2. **Terraform** → Infrastructure as Code
   - Installer Terraform
   - Creer le provider AWS
   - Provisionner VPC, subnets, security groups
   - Versionner l'infra dans un dossier `infra/` du repo

### Etape 1.2 : Registry Docker + deploiement API

3. **AWS ECR** → Registry Docker privee
   - Creer un repository ECR pour l'image API
   - Push de l'image Docker vers ECR
   - Provisionne via Terraform

4. **AWS EC2** → Hebergement API
   - Instance t2.micro (free tier)
   - Security Groups : ports 22 (SSH), 80 (HTTP), 443 (HTTPS)
   - Docker installe sur l'instance
   - Pull de l'image depuis ECR + docker compose up

### Etape 1.3 : Nginx + HTTPS (sur EC2, pas en local)

5. **Nginx** → Reverse Proxy (a deployer sur EC2 uniquement)
   - Ajouter au docker-compose de production (pas celui de dev)
   - SSL/HTTPS avec Let's Encrypt (Certbot)
   - Rate limiting et headers de securite
   - Necessite un domaine (meme temporaire avec IP elastique)
   - **Pourquoi pas en local** : pas de domaine, pas besoin de SSL, le mobile tape directement sur localhost:3000

6. **Neon** → Base de donnees PostgreSQL
   - Deja configure (free tier)
   - API sur EC2 se connecte a Neon via DATABASE_URL
   - Pas de PG dans le docker-compose de prod (economie de resources)

### Etape 1.4 : CI/CD

7. **GitHub Actions** → Pipeline CI/CD
   - Build de l'image Docker
   - Push vers ECR
   - Deploy sur EC2 (SSH ou AWS CodeDeploy)
   - Gratuit (2000 min/mois)

### Etape 1.5 : Distribution Mobile

8. **Firebase App Distribution** → Beta testing
   - Gratuit
   - iOS + Android
   - Distribuer aux testeurs sans passer par les stores

---

## Phase 2 : Dans 2-3 mois

9. **Migration Neon → AWS RDS**
   - Quand les bases AWS sont maitrisees
   - Infrastructure 100% AWS
   - Meilleure integration entre services

10. **Publication Stores**
    - App Store (iOS) - $99/an
    - Google Play (Android) - $25 one-time

---

## Phase 3 : Optionnel / Plus tard

| Service | Usage | Priorite |
|---------|-------|----------|
| AWS CloudFront | CDN - Performance globale | Quand users internationaux |
| AWS S3 | Stockage fichiers/images | Si besoin avatars, etc. |
| AWS Route 53 | Domaine personnalise | Quand pret pour prod |
| Redis (ElastiCache) | Cache | Si besoin performance |
| Prometheus + Grafana | Monitoring | Quand app en production |

---

## Stack technique finale

```
┌─────────────────────────────────────────────────────────────┐
│                    STACK PRONOAPP                            │
│                                                              │
│  IaC:            Terraform                                  │
│  Conteneurs:     Docker + AWS ECR                           │
│  Reverse Proxy:  Nginx + Let's Encrypt (SSL)                │
│  Backend:        AWS EC2                                    │
│  Database:       Neon (puis AWS RDS)                        │
│  CI/CD:          GitHub Actions                             │
│  Distribution:   Firebase App Distribution → Stores         │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## Technologies ecartees

| Techno | Raison |
|--------|--------|
| Jenkins | Legacy, GitHub Actions plus moderne et gratuit |
| AWS ALB | Nginx choisi pour l'apprentissage et le cout |
| AWS App Runner | EC2 + Nginx choisi pour plus de controle |
| Kubernetes (EKS) | Trop complexe pour commencer, possible plus tard |
| Docker pour le mobile | React Native = app native, pas de sens a containeriser |
