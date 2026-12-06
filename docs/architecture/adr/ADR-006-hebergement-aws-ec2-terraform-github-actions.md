# ADR-006 — Hébergement sur AWS EC2, infrastructure Terraform, déploiement par GitHub Actions

- **Statut :** Accepté (rétroactif — documenté dans `ROADMAP.md`) ; mise en œuvre réseau et proxy amendée par ADR-025
- **Date :** 2026-02-08 (`922f589`, `044d72f`), CI/CD le 2026-02-11 (`9f1d0ed`)
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-004, ADR-007, ADR-025

## Contexte

Premier déploiement de l'API. Objectifs écrits dans la ROADMAP : apprendre AWS (IAM, VPC, groupes de sécurité),
acquérir des compétences demandées sur le marché, coût minimal.

## Décision

- API conteneurisée (Docker), images dans ECR, exécutée sur une instance EC2 (t3.micro, Paris).
- Infrastructure décrite en Terraform (`infra/`) : « versionner l'infrastructure, compétence très demandée ».
- Reverse proxy prévu : Nginx avec Let's Encrypt.
- CI/CD GitHub Actions : build et envoi de l'image à chaque push sur `main`, déploiement par SSH (`deploy.sh`,
  `docker run`). CI des PR : lint et build.

## Options écartées (ROADMAP)

| Option | Raison écrite |
|---|---|
| Jenkins | « Legacy, GitHub Actions plus moderne et gratuit » |
| AWS ALB | « Nginx choisi pour l'apprentissage et le coût » |
| AWS App Runner | « EC2 + Nginx choisi pour plus de contrôle » |
| Kubernetes (EKS) | « Trop complexe pour commencer, possible plus tard » |

## Conséquences

- **Positives :** coût d'environ 11 USD par mois (rapport du 2026-05-23) ; infrastructure reconstructible, ce qui a
  servi lors de la fermeture de l'ancien compte AWS (novembre 2026).
- **Négatives :** instance unique (point de défaillance unique) ; t3.micro hors offre gratuite (le t2.micro n'existe
  pas à Paris, selon le rapport de coûts) ; Nginx jamais installé (remplacé par Caddy, ADR-025).
- **Événement :** fermeture de l'ancien compte AWS (813176029343) en novembre 2026 : instance, IP et images perdues,
  tout reconstruit par Terraform dans le compte 588153325310.

## Conditions de réévaluation

- Engagement de disponibilité ; mémoire de l'instance saturée de façon récurrente.

## Références

`ROADMAP.md`, `infra/`, `.github/workflows/`, rapport de coûts du 2026-05-23.
