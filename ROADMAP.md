# Roadmap Cloud - PronoApp

## Strategie : Hybride (Neon + AWS)

---

## Phase 1 : Deploiement initial

### Infrastructure

1. **Neon** → Base de donnees PostgreSQL
   - Setup rapide
   - Tier gratuit genereux
   - Serverless (economies)

2. **AWS EC2 ou App Runner** → Backend NestJS
   - Apprentissage des concepts AWS (IAM, VPC, Security Groups)
   - Hebergement de l'API

3. **Terraform** → Infrastructure as Code
   - Provisionner AWS automatiquement
   - Versionner l'infrastructure
   - Competence tres demandee sur le marche

4. **Docker** → Conteneurisation
   - Deja utilise en local
   - Pousser images vers AWS ECR
   - Deploiement reproductible

5. **Nginx** → Reverse Proxy
   - SSL/HTTPS avec Let's Encrypt (Certbot)
   - Rate limiting et securite
   - Competence universelle (pas de vendor lock-in)
   - Cache des reponses statiques

### CI/CD

6. **GitHub Actions** → Pipeline CI/CD
   - Gratuit (2000 min/mois)
   - Integration native GitHub
   - Standard moderne (pas Jenkins)

### Distribution Mobile

7. **Firebase App Distribution** → Beta testing
   - Gratuit
   - iOS + Android
   - Distribuer aux testeurs sans passer par les stores

---

## Phase 2 : Dans 2-3 mois

8. **Migration Neon → AWS RDS**
   - Quand les bases AWS sont maitrisees
   - Infrastructure 100% AWS
   - Meilleure integration entre services

9. **Publication Stores**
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
