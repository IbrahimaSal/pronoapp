# ADR-001 — Monorepo NX + pnpm : API NestJS et app React Native

- **Statut :** Proposé (rétroactif — motivations à confirmer)
- **Date :** 2025-10-28 (espace NX initial), 2025-11-12 (premier commit applicatif)
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-008 (data-service, 3e application), ADR-027 (web, 4e), ADR-028 (libs partagées)

## Contexte

Faits établis :
- `47bc079` (2025-10-28) crée un espace NX ; `0d620b7` (2025-11-12) ajoute `api/` (NestJS, build webpack),
  `api-e2e/` et `mobile/` (React Native CLI, dossiers `android/` et `ios/` natifs, sans Expo).
- Gestionnaire de paquets : pnpm (règle du projet : jamais `npx`).
- Le monorepo a ensuite accueilli `data-service/` (mars 2026), `web/` et `libs/shared/` (décembre 2026).

Motivations **à confirmer** : un seul dépôt pour un développeur seul, partage de code TypeScript, outillage NX
(graphe, cache, générateurs), React Native CLI plutôt qu'Expo pour garder la main sur le natif (OAuth, signature) ?

## Décision

Un monorepo NX géré par pnpm, TypeScript de bout en bout : backend NestJS, mobile React Native CLI.

## Options étudiées (reconstitution)

| Option | Bénéfices | Inconvénients |
|---|---|---|
| **Monorepo NX** | Un dépôt, un outillage, partage de code possible, CI unique | Configuration NX à suivre (versions, plugins) |
| Dépôts séparés | Indépendance, CI simples | Types dupliqués, versions à synchroniser |
| Expo au lieu de React Native CLI | Démarrage rapide, builds gérés | Moins de contrôle du natif ; services payants pour certains builds |

## Conséquences

- **Positives :** le partage réel n'est arrivé qu'en décembre 2026 (ADR-028), mais l'ajout du data-service et du web
  s'est fait sans nouveau dépôt.
- **Négatives :** jusqu'à US-098, les types de l'API étaient recopiés à la main dans le mobile ; une seule CI pour
  quatre applications (`ci.yml` : lint et build, aucun test).

## Conditions de réévaluation

- Équipes séparées par application, ou temps de CI qui devient un frein.

## Références

Commits `47bc079`, `0d620b7`, `3a193ba` ; `nx.json`, `package.json`.
