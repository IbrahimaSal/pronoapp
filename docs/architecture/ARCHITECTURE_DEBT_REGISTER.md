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
| DETTE-001 | Le démarrage du data-service coupe le direct | Mise en prod US-113 (2026-12-05) : conteneur `healthy` après 13 min ; le port HTTP n'ouvre qu'après le rattrapage, le calendrier J+45 et la synchronisation complète, ralentis par les `429` | Bootstrap synchrone du data-service ; ADR-018 (ordre de démarrage, quota) | Chaque déploiement ou redémarrage coupe scores en direct et socket ; un redémarrage pendant un match fait perdre le direct | data-service | Ouvrir le port et le healthcheck avant la synchronisation, qui passe en tâche de fond | Élevée | Résolu — US-119 (2026-12-06) : conteneur sain en 15, 15 et 16 s (3 déploiements réels), contre 13 min ; la synchronisation de démarrage tourne en tâche de fond, scénarios TA-1, 3, 5 à 9 dans `data-service/src/worker/scheduler.service.spec.ts` |
| DETTE-002 | Contrat implicite entre l'API et le schéma `ds` | US-113 : la colonne `kickoff_confirmed` a demandé une migration data-service, la recopie du modèle `DsFixture` dans l'API et un ordre de mise en prod imposé | [ADR-009](./adr/ADR-009-base-partagee-schema-ds.md) | Une colonne renommée ou retirée dans `ds` casse l'API à l'exécution, sans erreur de compilation | api, data-service | Court terme : test d'intégration qui compare les deux schémas `ds` ; à étudier : vue ou contrat versionné | Moyenne | Ouvert |
| DETTE-003 | Routes d'administration du data-service sans authentification | `data-service/src/admin/admin.controller.ts` sans guard ; seule protection : `respond 404` dans `deploy/Caddyfile` | Hors du modèle de rôles (ADR-013) ; ADR-025 | Une seule barrière : une erreur de routage Caddy expose synchronisation, backfill et changement de saison | data-service, Caddy | Authentifier les routes (jeton de service) en plus du blocage Caddy | Élevée | Ouvert — US-091 |
| DETTE-004 | Déploiement continu inopérant depuis le changement de compte AWS | Jusqu'au commit `5891023`, `deploy-api.yml` et `deploy-data-service.yml` visaient le compte fermé `813176029343` ; secrets GitHub non vérifiés ; aucun workflow pour le web | ADR-006, ADR-025 | Déploiements manuels seulement, sans contrôle reproductible | CI/CD | Vérifier les secrets, pousser `5891023`, ajouter un workflow web | Moyenne | En cours — US-087 |
| DETTE-005 | Signal de présence envoyé mais plus lu | `mobile/src/app/App.tsx` appelle `presenceService.wake()` toutes les 30 s ; l'API écrit `worker:presence:active` ; `PresenceService` est déclaré dans `data-service/src/worker/worker.module.ts` mais l'ordonnanceur ne l'utilise plus depuis `82cd606` | [ADR-015](./adr/ADR-015-ordonnanceur-selon-la-presence.md) (déprécié) | Requêtes et écritures Redis inutiles, batterie ; code mort qui trompe la lecture (BUG-024 en est né) | mobile, api, data-service | Retirer le signal, le module de présence de l'API et `PresenceService` ; ou réutiliser la présence pour un besoin réel | Faible | Ouvert |
| DETTE-006 | Quota de calcul de la base gratuite | Quota de 100 CU-heures épuisé en juillet 2026, base inaccessible jusqu'au mois suivant (US-092) ; la production interroge la base en continu | [ADR-004](./adr/ADR-004-base-postgresql-neon.md) | Arrêt complet de l'application en fin de mois | Base | Mesurer la consommation, espacer les traitements hors matchs ou passer à un plan payant | Élevée | Ouvert — US-092 |
| DETTE-007 | Deux outils de migration et migration initiale vide | `api/database/` (Flyway, `V1.0.0__authentication.sql`) et `scripts/flyway-migrate.sh` (appelé par le `Makefile`) toujours présents ; la migration initiale de l'API ne crée pas le schéma `public` (BUG-025, hors périmètre) | [ADR-002](./adr/ADR-002-migrations-flyway-et-client-prisma.md), [ADR-012](./adr/ADR-012-prisma-migrate-et-db-push-au-demarrage.md) | Une base vierge ne peut pas être construite par les migrations de l'API : environnement neuf, reprise après sinistre ou tests de bout en bout compliqués | api | Migration Prisma de référence qui crée tout `public` ; retirer Flyway | Moyenne | Ouvert |

## Éléments à investiguer

Hypothèses ou risques plausibles, non classés comme dette tant qu'un constat ne les établit pas.

| Sujet | Pourquoi c'est plausible | Comment vérifier |
|---|---|---|
| Événement `MATCH_FINISHED` perdu pendant que l'API tourne | Redis pub/sub livre au plus une fois ; le rattrapage ne s'exécute qu'au démarrage de l'API (`match-finished.listener.ts`) | Chercher des matchs `FINISHED` avec pronostics `PENDING` depuis plus d'une heure |
| Accès Prisma hors repository | `match-finished.listener.ts` appelle `this.prisma.dsFixture` directement, contrairement à la règle d'isolation | Inventaire des appels Prisma hors `infrastructure/` |
| Instance unique, point de défaillance | Toute la pile tourne sur une EC2 (ADR-025) | Mesurer la disponibilité réelle ; journal des incidents |
| Redis partagé en `noeviction`, 96 Mo | Files BullMQ et sessions web dans le même Redis (conception web) | Suivre `used_memory` en production |
| Transitions `FINISHED → SCHEDULED` refusées en boucle | Logs répétés notés dans BUG-034 | Compter les occurrences et identifier les matchs |
| Quota de l'offre gratuite du fournisseur | `429` fréquents au démarrage (BUG-034) | Compter les `429` par heure |
| Jeton d'accès de 2 h non révocable | Un changement de rôle ou une déconnexion n'agit qu'à expiration (ADR-003) | Décider si un effet immédiat est requis |
| Routes d'authentification sans limite de débit | Quota Brevo et essais de mots de passe exposés (US-082) | Revue de sécurité ; journaux de l'API |
| Base à Londres, application à Paris | Latence à chaque requête (ADR-004) | Mesurer le temps des requêtes en production |
| Types partagés écrits à la main | Rien ne garantit leur accord avec les réponses de l'API (ADR-028) | Comparer au Swagger ; compter les écarts trouvés en Phase 3 |
| Notation d'un match : requêtes par pronostic (N+1) | `CalculatePointsForEventUseCase.execute` boucle sur les pronostics ; pour chacun : mise à jour du pronostic, 3 × (`rankings.findFirst` + `update`/`create`), `users.update`, `league_members.updateMany` (code lu le 2026-12-06) ; principe de performance (specs § 1.1) et quota Neon (US-092) | Compter les requêtes SQL et mesurer la durée de notation d'un match à N pronostics (log Prisma) |
| Plugin Firebase encore appliqué | Vestige d'ADR-007 (US-093) | Vérifier le build Android |

### Résolus

| Sujet | Résolution |
|---|---|
| Masquage des pronostics d'autrui avant le coup d'envoi non testé | US-117 (2026-12-06) : audit de `api/src` et `data-service/src`, seul `GET /predictions/fixture/:fixtureId/leagues` renvoie des pronostics d'autres joueurs (garde JWT globale) ; masquage verrouillé par `api/test/predictions-reveal.e2e-spec.ts` (15 tests, mutation détectée). Limite : la suite e2e ne tourne pas en CI (décision de l'utilisateur en attente) |

## Règles de clôture

Une entrée est résolue quand le constat est réduit et que le critère de vérification est satisfait (mesure, test,
revue). La clôture d'un ticket ne suffit pas.
