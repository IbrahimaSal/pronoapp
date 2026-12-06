# ADR-005 — Production sur une instance EC2 unique avec docker compose

- **Statut :** Proposé (rétroactif — motivations à confirmer)
- **Date :** 2026-12-06 (reconstitution) ; instance recréée dans le nouveau compte en novembre 2026
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-004
- **Tickets :** US-096 (t3.small)

## Contexte

Faits établis :
- Une instance EC2 t3.small (eu-west-3) héberge redis, data-service, api, web et caddy via
  `deploy/docker-compose.prod.yml` dans `/opt/matchflair` ; infrastructure en Terraform (`infra/`).
- Base hors instance (Neon, plan gratuit, Londres). Images dans ECR.
- Budget AWS surveillé à 10 USD par mois.

Motivations **à confirmer** : coût, simplicité d'exploitation pour un développeur seul, volume d'utilisateurs faible ?

## Décision

Une seule machine, une pile docker compose, Caddy en frontal pour HTTPS et le routage.

## Options étudiées

| Option | Bénéfices | Inconvénients | Verdict |
|---|---|---|---|
| **EC2 unique + compose** | Coût minimal, un seul endroit à surveiller, Terraform simple | Point de défaillance unique, mises à jour avec coupure possible | **Retenue** |
| ECS Fargate | Pas de serveur à gérer, redémarrages automatiques | Coût par service, configuration plus lourde | Non retenue (motif à confirmer) |
| Kubernetes | Haute disponibilité, déploiements progressifs | Disproportionné pour l'équipe et le volume | Non retenue |

## Conséquences

- **Positives :** coût et exploitation réduits ; déploiement ciblé d'un service (`compose pull` + `up -d --no-deps`).
- **Négatives :** panne de l'instance = arrêt complet ; mémoire partagée entre cinq conteneurs.
- **Compromis acceptés :** disponibilité limitée en échange du coût.

## Vérification (fitness functions)

- Limites mémoire par conteneur dans le compose ; alerte budget AWS.

## Conditions de réévaluation

- Utilisateurs payants ou engagement de disponibilité.
- Mémoire de l'instance saturée de façon récurrente.

## Références

`infra/`, `deploy/docker-compose.prod.yml`, `deploy/Caddyfile`, `deploy/update.sh`.
