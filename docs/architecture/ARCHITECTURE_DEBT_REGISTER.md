# Registre de dette architecturale — MatchFlair

> Dettes et compromis établis par un constat. Ne pas y inscrire des problèmes imaginés : les hypothèses vont dans
> « Éléments à investiguer ». Un ADR explique un choix ; ce registre suit ce qu'il coûte.

## Échelle de priorité

- **Critique** : menace majeure sur une capacité métier, la sécurité, l'intégrité des données ou la continuité.
- **Élevée** : risque important ou coût récurrent significatif.
- **Moyenne** : coût ou risque maîtrisé, mais qui augmente avec le temps.
- **Faible** : impact limité ou amélioration non urgente.

## Entrées

| ID | Titre | Constat / preuve | Origine / ADR | Impact et risque | Périmètre | Remédiation | Priorité | Statut |
|---|---|---|---|---|---|---|---|---|
| DETTE-001 | Le démarrage du data-service coupe le direct | Mise en prod US-113 (2026-12-05) : conteneur `healthy` après 13 min ; le port HTTP n'ouvre qu'après le rattrapage, le calendrier J+45 et la synchronisation complète, ralentis par les `429` | Bootstrap synchrone du data-service | Chaque déploiement ou redémarrage coupe scores en direct et socket ; un redémarrage pendant un match fait perdre le direct | data-service | Ouvrir le port et le healthcheck avant la synchronisation, qui passe en tâche de fond | Élevée | Ouvert — ticket à créer |
| DETTE-002 | Contrat implicite entre l'API et le schéma `ds` | US-113 : la colonne `kickoff_confirmed` a demandé une migration data-service, la recopie du modèle `DsFixture` dans l'API et un ordre de mise en prod imposé | [ADR-002](./adr/ADR-002-base-partagee-schema-ds.md) | Une colonne renommée ou retirée dans `ds` casse l'API à l'exécution, sans erreur de compilation | api, data-service | Court terme : test d'intégration qui compare les deux schémas `ds` ; à étudier : vue ou contrat versionné | Moyenne | Ouvert |
| DETTE-003 | Routes d'administration du data-service sans authentification | `data-service/src/admin/admin.controller.ts` sans guard ; seule protection : `respond 404` dans `deploy/Caddyfile` | Choix d'exploitation (non documenté) | Une seule barrière : une erreur de routage Caddy expose synchronisation, backfill et changement de saison | data-service, Caddy | Authentifier les routes (jeton de service) en plus du blocage Caddy | Élevée | Ouvert |
| DETTE-004 | Déploiement continu inopérant depuis le changement de compte AWS | Jusqu'au commit `5891023`, `deploy-api.yml` et `deploy-data-service.yml` visaient le compte fermé `813176029343` ; secrets GitHub non vérifiés ; aucun workflow pour le web | Migration de compte (nov. 2026) | Déploiements manuels seulement, sans contrôle reproductible | CI/CD | Vérifier les secrets, pousser `5891023`, ajouter un workflow web | Moyenne | En cours |

## Éléments à investiguer

Hypothèses ou risques plausibles, non classés comme dette tant qu'un constat ne les établit pas.

| Sujet | Pourquoi c'est plausible | Comment vérifier |
|---|---|---|
| Événement `MATCH_FINISHED` perdu pendant que l'API tourne | Redis pub/sub livre au plus une fois ; le rattrapage ne s'exécute qu'au démarrage de l'API (`match-finished.listener.ts`) | Chercher des matchs `FINISHED` avec pronostics `PENDING` depuis plus d'une heure |
| Accès Prisma hors repository | `match-finished.listener.ts` appelle `this.prisma.dsFixture` directement, contrairement à la règle d'isolation | Inventaire des appels Prisma hors `infrastructure/` |
| Instance unique, point de défaillance | Toute la pile tourne sur une EC2 (ADR-005) | Mesurer la disponibilité réelle ; journal des incidents |
| Redis partagé en `noeviction`, 96 Mo | Files BullMQ et sessions web dans le même Redis (conception web) | Suivre `used_memory` en production |
| Transitions `FINISHED → SCHEDULED` refusées en boucle | Logs répétés notés dans BUG-034 | Compter les occurrences et identifier les matchs |
| Quota de l'offre gratuite du fournisseur | `429` fréquents au démarrage (BUG-034) | Compter les `429` par heure |

## Règles de clôture

Une entrée est résolue quand le constat est réduit et que le critère de vérification est satisfait (mesure, test,
revue). La clôture d'un ticket ne suffit pas.
