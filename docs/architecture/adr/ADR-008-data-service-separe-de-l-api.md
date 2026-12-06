# ADR-008 — Un data-service séparé de l'API

- **Statut :** Proposé (rétroactif — motivations à confirmer)
- **Date :** 2026-03-09 (`06212cb`, « nouveau microservice NX »), réécrit le 2026-03-10 (`1300e75`)
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-009, ADR-010, ADR-011, ADR-018

## Contexte

Faits établis :
- En février 2026, l'API portait elle-même un module `live` (contrôleur `/live`, gateway WebSocket, flux Redis) et la
  synchronisation multi-sports (`06212cb`).
- Le 2026-03-09, un « nouveau microservice NX » `data-service/` apparaît (4 sports, WebSocket SportDevs, polling
  AllSports et API-Sports) ; le 2026-03-10, il est réécrit (AllSports, BullMQ, Prisma) et le mobile lit le direct
  sur le data-service (port 3001, `90c81db`).
- Depuis, le data-service porte l'acquisition des données sportives, la machine à états des matchs et la diffusion
  du direct ; l'API porte le métier (comptes, ligues, pronostics, points, classements).
- Le fournisseur a changé deux fois (ADR-011, ADR-018) ; les deux changements sont restés dans le data-service.

Motivations **à confirmer** : isoler le fournisseur (volatil, quotas), isoler la charge du direct, déployer l'un sans
l'autre ?

## Décision

Deux applications déployées séparément : le data-service possède les données sportives et le direct, l'API possède
le métier des pronostics.

## Options

| Option | Bénéfices | Inconvénients |
|---|---|---|
| Garder le direct et la synchronisation dans l'API (état de février 2026) | Un déploiement, transactions locales | Un redémarrage coupe tout ; fournisseur mêlé au métier |
| **Service séparé** | Fournisseur isolé, cycle de vie propre | Contrat de données et d'événements à tenir (ADR-009, ADR-010) |

## Conséquences

- **Positives :** deux changements de fournisseur contenus dans le data-service ; un déploiement de l'API ne coupe
  pas le direct.
- **Négatives :** indépendance partielle, car les services partagent la base (ADR-009) et Redis (ADR-010) ; le
  démarrage du data-service bloque son port environ 13 min (DETTE-001).
- **Compromis :** découpage guidé par la volatilité (le fournisseur) plutôt que par le domaine métier.

## Vérification (fitness functions)

- Aucun import de code entre `api/src` et `data-service/src` (règle de lint NX à créer).

## Conditions de réévaluation

- Si la plupart des évolutions touchent toujours les deux services ensemble ; si un second sport ou fournisseur
  revient (le découpage devient plus précieux).

## Références

Commits `06212cb`, `1300e75`, `90c81db` ; `docs/specs-techniques-data-service.md`.
