# ADR-025 — Pile docker compose derrière Caddy en HTTPS, sur une instance unique

- **Statut :** Accepté (rétroactif — documenté dans US-086)
- **Date :** 2026-12-03 (`2566704`)
- **Décideurs :** utilisateur
- **Décisions liées :** amende ADR-006 (Nginx prévu, `docker run` par service) ; ADR-027

## Contexte

Reconstruction de la production dans le nouveau compte AWS après la fermeture de l'ancien. Le Play Store et iOS
exigent HTTPS. Il faut héberger Redis, l'API et le data-service ensemble.

## Décision

- Une instance EC2 avec `docker compose` dans `/opt/matchflair` : `redis` (réseau interne, mémoire plafonnée,
  `noeviction`), `data-service`, `api`, puis `web` (ADR-027), et `caddy`.
- Caddy : certificats Let's Encrypt automatiques, routage par domaine (`matchflair.app`, `api.`, `live.`), blocage
  des routes d'administration du data-service.
- Ports publics 80 et 443 ; limites mémoire par conteneur ; swap de 2 Go.
- Mise à jour ciblée d'un service : `compose pull <service>` puis `up -d --no-deps <service>`.

## Options

| Option | Verdict |
|---|---|
| ElastiCache pour Redis | Écarté (US-086) : payant, disproportionné |
| t3.small d'emblée | Écarté (US-086) puis adopté le 2026-12-04 pour le web (US-096) |
| Nginx + Certbot (prévu par ADR-006) | Remplacé par Caddy ; motivation **à confirmer** (certificats automatiques, configuration courte ?) |
| ECS ou Kubernetes | Non étudiés : disproportionnés |

## Conséquences

- **Positives :** HTTPS sans maintenance de certificats ; coût minimal ; reconstructible.
- **Négatives :** instance unique (arrêt complet en cas de panne) ; Redis partagé entre files BullMQ et sessions web ;
  derrière Caddy, toutes les connexions semblaient venir de la même IP (BUG-031) ; déploiement continu inopérant
  depuis le changement de compte (DETTE-004).

## Conditions de réévaluation

- Utilisateurs payants ou engagement de disponibilité ; mémoire saturée de façon récurrente.

## Références

US-086, US-096, BUG-031, `deploy/docker-compose.prod.yml`, `deploy/Caddyfile`.
