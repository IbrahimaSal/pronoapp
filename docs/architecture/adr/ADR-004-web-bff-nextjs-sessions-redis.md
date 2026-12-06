# ADR-004 — Web en Next.js BFF, sessions Redis derrière un cookie opaque

- **Statut :** Accepté (décision du 2026-12-03, conception du 2026-12-04, consignée ici le 2026-12-06)
- **Date :** 2026-12-04
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-005
- **Tickets :** US-096 (t3.small), US-099 (socle web), US-100 (session et connexion)

## Contexte

Rendre l'application disponible sur le web avant de traiter la sécurité, avec un framework reconnu. Le navigateur ne
sait pas garder un secret comme une application native : un jeton de renouvellement de 7 jours dans le
`localStorage` peut être emporté par un script injecté. L'API vérifie déjà Google et Microsoft à partir d'un
`idToken`, et Redis existe en production. Source : `docs/superpowers/specs/2026-12-04-web-frontend-design.md`.

## Décision

Next.js (App Router) auto-hébergé en conteneur sur l'instance EC2. Lectures en Server Components, écritures en Server
Actions. Les jetons restent côté serveur dans Redis (`web:session:<id>`), le navigateur ne reçoit qu'un cookie opaque
`httpOnly`, `Secure`, `SameSite=Lax`. Le direct reste une connexion directe du navigateur au data-service.

## Options étudiées

| Sujet | Options écartées | Raison |
|---|---|---|
| Données | Relais `/bff/*` avec écrans client ; hybride | Pages vides au chargement, aperçus de partage difficiles, deux chemins à maintenir |
| Connexion | Jetons dans le `localStorage` | Jeton réutilisable emporté par XSS ; le serveur ignore qui est connecté |
| Sessions | Cookie chiffré contenant les jetons ; sessions en mémoire | Pas de révocation, limite de 4 Ko ; tout le monde déconnecté à chaque redémarrage |
| Hébergement | Vercel ; SPA React + Vite ; Angular | Plan gratuit non commercial, deux plateformes ; choix de Next.js par l'utilisateur |

## Conséquences

- **Positives :** aucun jeton dans le navigateur ; révocation réelle ; pages remplies dès le premier rendu ; contrat
  de l'API inchangé.
- **Négatives :** chaque écran mobile est réécrit en découpant serveur et client ; Redis devient critique pour la
  connexion web ; instance passée en t3.small.
- **Compromis acceptés :** coût et mémoire de l'instance en échange d'une seule plateforme (AWS, Terraform).

## Vérification (fitness functions)

- Aucun client API ni jeton importé dans un fichier client (`/web-impl`, sortie de phase).
- Chaque Server Action vérifie la session en première instruction (relecture `/web-impl`).

## Conditions de réévaluation

- Mémoire de l'instance saturée, ou Redis évincé (`noeviction`, 96 Mo partagés avec BullMQ).
- Besoin d'un rendu statique massif ou de plusieurs régions.

## Références

`web/src/server/session/`, `docs/superpowers/specs/2026-12-04-web-frontend-design.md`, `/web-impl`.
