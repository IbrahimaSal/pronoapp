# ADR-001 — API et data-service déployés séparément

- **Statut :** Proposé (rétroactif — motivations à confirmer)
- **Date :** 2026-12-06 (reconstitution) ; décision d'origine vers février 2026 (spécification du data-service)
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-002, ADR-003
- **Tickets :** US-052, US-053 (migration de fournisseur)

## Contexte

Faits établis :
- Deux applications NestJS distinctes dans le monorepo : `api/` (port 3000) et `data-service/` (port 3001), chacune
  avec son image Docker, son conteneur et son workflow de déploiement.
- Le data-service porte tout ce qui dépend du fournisseur de données sportives : synchronisation, machine à états des
  matchs, diffusion du direct (socket.io, SSE), files BullMQ. L'API porte le métier : comptes, ligues, pronostics,
  points, classements.
- Le fournisseur a déjà changé une fois (AllSports → football-data.org, US-052) ; le changement est resté dans le
  data-service.

Motivations **à confirmer** par l'utilisateur : isoler le fournisseur, isoler la charge du direct, déployer l'un sans
l'autre, autre ?

## Décision

Deux unités de déploiement : le data-service possède l'acquisition des données sportives et le direct, l'API possède
le métier des pronostics.

## Options étudiées

| Option | Bénéfices | Inconvénients | Verdict |
|---|---|---|---|
| Monolithe modulaire unique | Un déploiement, transactions locales, pas de contrat inter-services | Un redémarrage coupe à la fois l'API et le direct ; cycles de vie mêlés | Non retenue (motif à confirmer) |
| **Deux services** | Fournisseur et direct isolés du métier ; déploiements indépendants | Deux déploiements, contrat de données et d'événements à tenir (ADR-002, ADR-003) | **Retenue** |

## Conséquences

- **Positives :** changement de fournisseur contenu dans le data-service ; un déploiement de l'API ne coupe pas le
  direct.
- **Négatives :** l'indépendance n'est que partielle, car les deux partagent la base et Redis (ADR-002, ADR-003) ; un
  démarrage du data-service coupe le direct pendant environ 13 min (DETTE-001).
- **Compromis acceptés :** granularité de service guidée par la volatilité (fournisseur) plutôt que par le domaine.

## Vérification (fitness functions)

- Aucun import de code entre `api/src` et `data-service/src` (à automatiser par une règle de lint d'imports NX).

## Conditions de réévaluation

- Si la plupart des évolutions touchent toujours les deux services ensemble, le découpage coûte sans protéger.
- Si un second sport ou un second fournisseur arrive, le découpage devient plus précieux.

## Références

`api/`, `data-service/`, `docs/specs-techniques-data-service.md`, `deploy/docker-compose.prod.yml`.
